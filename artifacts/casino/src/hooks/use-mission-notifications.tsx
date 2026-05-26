import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useListMissions, getListMissionsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { Gift, Target } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

function getMissionTypeLabel(type: string): string {
  switch (type) {
    case "play_games": return "🎮";
    case "win_streak": return "🔥";
    case "wager_total": return "💎";
    case "place_bet": return "🏆";
    case "chat_messages": return "💬";
    default: return "⭐";
  }
}

export function useMissionNotifications(isAuthenticated: boolean) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const prevStatuses = useRef<Map<number, string>>(new Map());
  const initialized = useRef(false);

  const { data: missions } = useListMissions({
    query: {
      queryKey: getListMissionsQueryKey(),
      enabled: isAuthenticated,
      refetchInterval: 15_000,
      refetchIntervalInBackground: false,
    },
  });

  useEffect(() => {
    if (!missions || !isAuthenticated) return;

    if (!initialized.current) {
      missions.forEach((m) => prevStatuses.current.set(m.id, m.status));
      initialized.current = true;
      return;
    }

    missions.forEach((mission) => {
      const prev = prevStatuses.current.get(mission.id);
      const isNewCompletion =
        mission.status === "completed" &&
        prev !== "completed" &&
        prev !== "claimed";

      if (isNewCompletion) {
        const emoji = getMissionTypeLabel(mission.type);

        toast({
          title: `${emoji} Mission Complete!`,
          description: (
            <div className="flex flex-col gap-1 mt-0.5">
              <span className="font-semibold text-white">{mission.name}</span>
              <div className="flex items-center gap-1.5 text-sm">
                <Gift className="w-3.5 h-3.5 text-primary" />
                <span className="text-primary font-bold">
                  ${mission.rewardAmount} {mission.rewardType.toUpperCase()}
                </span>
                <span className="text-muted-foreground">ready to claim</span>
              </div>
            </div>
          ) as any,
          action: (
            <ToastAction
              altText="Claim reward"
              className="border-primary/50 text-primary hover:bg-primary/20 hover:text-primary font-semibold"
              onClick={() => {
                navigate("/missions");
                queryClient.invalidateQueries({ queryKey: getListMissionsQueryKey() });
              }}
            >
              Claim
            </ToastAction>
          ),
          className:
            "border-primary/40 bg-card shadow-[0_0_20px_rgba(20,200,100,0.15)] [&>div]:items-start",
          duration: 8000,
        });
      }

      prevStatuses.current.set(mission.id, mission.status);
    });
  }, [missions, isAuthenticated, toast, navigate, queryClient]);
}
