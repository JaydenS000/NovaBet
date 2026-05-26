import React, { createContext, useContext, useState, ReactNode } from "react";
import { PlaceBetLeg } from "@workspace/api-client-react";

interface BetSlipLeg extends PlaceBetLeg {
  id: string; // unique local ID
  eventName: string;
  selectionName: string;
  marketName: string;
}

interface BetSlipContextType {
  legs: BetSlipLeg[];
  addLeg: (leg: Omit<BetSlipLeg, "id">) => void;
  removeLeg: (selectionId: number) => void;
  clearSlip: () => void;
  totalOdds: number;
}

const BetSlipContext = createContext<BetSlipContextType | undefined>(undefined);

export function BetSlipProvider({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<BetSlipLeg[]>([]);

  const addLeg = (leg: Omit<BetSlipLeg, "id">) => {
    setLegs((prev) => {
      if (prev.find((l) => l.selectionId === leg.selectionId)) return prev; // already exists
      if (prev.length >= 8) return prev; // max 8 legs
      return [...prev, { ...leg, id: Math.random().toString(36).substring(7) }];
    });
  };

  const removeLeg = (selectionId: number) => {
    setLegs((prev) => prev.filter((l) => l.selectionId !== selectionId));
  };

  const clearSlip = () => {
    setLegs([]);
  };

  const totalOdds = legs.reduce((acc, leg) => acc * leg.odds, 1);

  return (
    <BetSlipContext.Provider value={{ legs, addLeg, removeLeg, clearSlip, totalOdds }}>
      {children}
    </BetSlipContext.Provider>
  );
}

export function useBetSlip() {
  const context = useContext(BetSlipContext);
  if (context === undefined) {
    throw new Error("useBetSlip must be used within a BetSlipProvider");
  }
  return context;
}
