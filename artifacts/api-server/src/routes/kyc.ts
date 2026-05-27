import { Router } from "express";
import { db } from "@workspace/db";
import { kycSubmissionsTable, usersTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

// GET /api/kyc/status — current user's KYC status and documents
router.get("/kyc/status", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const [dbUser] = await db
    .select({ kycStatus: usersTable.kycStatus })
    .from(usersTable)
    .where(eq(usersTable.id, user.id));

  const submissions = await db
    .select({
      id: kycSubmissionsTable.id,
      userId: kycSubmissionsTable.userId,
      documentType: kycSubmissionsTable.documentType,
      status: kycSubmissionsTable.status,
      fileName: kycSubmissionsTable.fileName,
      notes: kycSubmissionsTable.notes,
      reviewedAt: kycSubmissionsTable.reviewedAt,
      createdAt: kycSubmissionsTable.createdAt,
    })
    .from(kycSubmissionsTable)
    .where(eq(kycSubmissionsTable.userId, user.id))
    .orderBy(desc(kycSubmissionsTable.createdAt));

  return res.json({
    kycStatus: dbUser?.kycStatus ?? "not_started",
    submissions,
  });
});

// POST /api/kyc/submit — upload a document
router.post("/kyc/submit", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { documentType, fileData, fileName } = req.body ?? {};

  if (!documentType || !fileData || !fileName) {
    return res.status(400).json({ error: "documentType, fileData, and fileName are required" });
  }

  const validTypes = ["government_id", "proof_of_address", "selfie"];
  if (!validTypes.includes(documentType)) {
    return res.status(400).json({ error: "Invalid document type" });
  }

  if (fileData.length > 15_000_000) {
    return res.status(400).json({ error: "File too large. Maximum size is 10 MB." });
  }

  // Delete any existing submission for the same document type and re-insert
  const existingDocs = await db
    .select({ id: kycSubmissionsTable.id, documentType: kycSubmissionsTable.documentType })
    .from(kycSubmissionsTable)
    .where(eq(kycSubmissionsTable.userId, user.id));

  const match = existingDocs.find((d) => d.documentType === documentType);
  if (match) {
    await db.delete(kycSubmissionsTable).where(eq(kycSubmissionsTable.id, match.id));
  }

  const [submission] = await db
    .insert(kycSubmissionsTable)
    .values({
      userId: user.id,
      documentType,
      fileData,
      fileName,
      status: "pending",
    })
    .returning();

  // Update user KYC status to "pending" if not already approved
  const [dbUser] = await db
    .select({ kycStatus: usersTable.kycStatus })
    .from(usersTable)
    .where(eq(usersTable.id, user.id));

  if (dbUser?.kycStatus === "not_started" || dbUser?.kycStatus === "rejected") {
    await db
      .update(usersTable)
      .set({ kycStatus: "pending" })
      .where(eq(usersTable.id, user.id));
  }

  return res.json({
    id: submission.id,
    userId: submission.userId,
    documentType: submission.documentType,
    status: submission.status,
    fileName: submission.fileName,
    notes: submission.notes,
    reviewedAt: submission.reviewedAt,
    createdAt: submission.createdAt,
  });
});

// GET /api/admin/kyc — admin: list all KYC submissions
router.get("/admin/kyc", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  if (!["admin", "super_admin"].includes(user.role)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { status } = req.query as { status?: string };

  const all = await db
    .select({
      id: kycSubmissionsTable.id,
      userId: kycSubmissionsTable.userId,
      username: usersTable.username,
      email: usersTable.email,
      documentType: kycSubmissionsTable.documentType,
      status: kycSubmissionsTable.status,
      fileName: kycSubmissionsTable.fileName,
      notes: kycSubmissionsTable.notes,
      reviewedAt: kycSubmissionsTable.reviewedAt,
      createdAt: kycSubmissionsTable.createdAt,
    })
    .from(kycSubmissionsTable)
    .innerJoin(usersTable, eq(usersTable.id, kycSubmissionsTable.userId))
    .orderBy(desc(kycSubmissionsTable.createdAt));

  const filtered = status ? all.filter((s) => s.status === status) : all;

  return res.json({ submissions: filtered, total: filtered.length });
});

// PATCH /api/admin/kyc/:id — approve or reject a submission
router.patch("/admin/kyc/:id", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  if (!["admin", "super_admin"].includes(user.role)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const id = parseInt(req.params.id, 10);
  const { status, notes } = req.body ?? {};

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
  }

  const [submission] = await db
    .update(kycSubmissionsTable)
    .set({ status, notes: notes ?? null, reviewedAt: new Date() })
    .where(eq(kycSubmissionsTable.id, id))
    .returning();

  if (!submission) {
    return res.status(404).json({ error: "Submission not found" });
  }

  // Recompute overall KYC status for this user
  const allUserSubs = await db
    .select({ status: kycSubmissionsTable.status, documentType: kycSubmissionsTable.documentType })
    .from(kycSubmissionsTable)
    .where(eq(kycSubmissionsTable.userId, submission.userId));

  const hasRejected = allUserSubs.some((s) => s.status === "rejected");
  const requiredTypes = ["government_id", "proof_of_address", "selfie"];
  const allApproved = requiredTypes.every((t) =>
    allUserSubs.some((s) => s.documentType === t && s.status === "approved")
  );

  let newKycStatus = "pending";
  if (allApproved) newKycStatus = "approved";
  else if (hasRejected) newKycStatus = "rejected";

  await db
    .update(usersTable)
    .set({ kycStatus: newKycStatus })
    .where(eq(usersTable.id, submission.userId));

  return res.json({
    id: submission.id,
    userId: submission.userId,
    documentType: submission.documentType,
    status: submission.status,
    fileName: submission.fileName,
    notes: submission.notes,
    reviewedAt: submission.reviewedAt,
    createdAt: submission.createdAt,
  });
});

export default router;
