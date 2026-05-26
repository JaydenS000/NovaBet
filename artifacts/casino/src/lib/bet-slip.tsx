import React, { createContext, useContext, useState, ReactNode } from "react";
import { PlaceBetLeg } from "@workspace/api-client-react";

export interface BetSlipLeg extends PlaceBetLeg {
  id: string;
  eventName: string;
  selectionName: string;
  marketName: string;
}

interface BetSlipContextType {
  legs: BetSlipLeg[];
  stake: string;
  setStake: (stake: string) => void;
  addLeg: (leg: Omit<BetSlipLeg, "id">) => void;
  removeLeg: (selectionId: number) => void;
  clearSlip: () => void;
  totalOdds: number;
  potentialWin: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const BetSlipContext = createContext<BetSlipContextType | undefined>(undefined);

export function BetSlipProvider({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<BetSlipLeg[]>([]);
  const [stake, setStake] = useState<string>("10");
  const [isOpen, setIsOpen] = useState(false);

  const addLeg = (leg: Omit<BetSlipLeg, "id">) => {
    setLegs((prev) => {
      if (prev.find((l) => l.selectionId === leg.selectionId)) return prev;
      if (prev.length >= 8) return prev;
      const updated = [...prev, { ...leg, id: Math.random().toString(36).substring(7) }];
      return updated;
    });
    setIsOpen(true);
  };

  const removeLeg = (selectionId: number) => {
    setLegs((prev) => {
      const updated = prev.filter((l) => l.selectionId !== selectionId);
      if (updated.length === 0) setIsOpen(false);
      return updated;
    });
  };

  const clearSlip = () => {
    setLegs([]);
    setIsOpen(false);
  };

  const totalOdds = legs.reduce((acc, leg) => acc * leg.odds, 1);
  const stakeNum = parseFloat(stake) || 0;
  const potentialWin = stakeNum * totalOdds;

  return (
    <BetSlipContext.Provider value={{ legs, stake, setStake, addLeg, removeLeg, clearSlip, totalOdds, potentialWin, isOpen, setIsOpen }}>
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
