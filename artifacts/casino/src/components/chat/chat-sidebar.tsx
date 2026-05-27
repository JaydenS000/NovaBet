import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { 
  useGetChatMessages, 
  useSendChatMessage,
  useTipUser,
  useSendRain,
  getGetChatMessagesQueryKey 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Send, MessageSquare, Gift, CloudRain, Coins, Zap } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  hideHeader?: boolean;
  isOpen?: boolean;
  onUnreadChange?: (count: number) => void;
}

function TipBadge({ metadata }: { metadata: any }) {
  return (
    <div className="flex items-center gap-2 mt-1 px-3 py-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs">
      <Gift className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
      <span className="text-blue-300 font-medium">
        <span className="text-white font-semibold">{metadata?.sender}</span> tipped{" "}
        <span className="text-white font-semibold">{metadata?.recipient}</span>{" "}
        <span className="text-blue-200 font-bold">${Number(metadata?.amount).toFixed(2)}</span>
      </span>
    </div>
  );
}

function RainBadge({ metadata }: { metadata: any }) {
  return (
    <div className="flex items-center gap-2 mt-1 px-3 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-xs">
      <CloudRain className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
      <span className="text-indigo-300 font-medium">
        <span className="text-white font-semibold">{metadata?.sender}</span>{" "}
        rained <span className="text-white font-bold">${Number(metadata?.totalAmount).toFixed(2)}</span>{" "}
        (<span className="text-indigo-200">${Number(metadata?.perPerson).toFixed(2)} each</span>) on{" "}
        {metadata?.recipients?.length ?? 0} users!
      </span>
    </div>
  );
}

export function ChatSidebar({ hideHeader, isOpen = true, onUnreadChange }: ChatSidebarProps = {}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [tipUsername, setTipUsername] = useState("");
  const [tipAmount, setTipAmount] = useState("");
  const [rainAmount, setRainAmount] = useState("");
  const [tipOpen, setTipOpen] = useState(false);
  const [rainOpen, setRainOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const prevLengthRef = useRef<number>(0);

  const { data: messages = [], isLoading } = useGetChatMessages(
    { limit: 50 },
    { 
      query: { 
        queryKey: getGetChatMessagesQueryKey({ limit: 50 }),
        refetchInterval: 3000
      } 
    }
  );

  const sendMessage = useSendChatMessage();
  const tipUser = useTipUser();
  const sendRain = useSendRain();

  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  // Track unread messages when chat is closed
  useEffect(() => {
    if (!isOpen && messages.length > prevLengthRef.current) {
      const diff = messages.length - prevLengthRef.current;
      onUnreadChange?.(diff);
    }
    prevLengthRef.current = messages.length;
  }, [messages.length, isOpen, onUnreadChange]);

  // Reset unread when chat opens
  useEffect(() => {
    if (isOpen) {
      prevLengthRef.current = messages.length;
    }
  }, [isOpen, messages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user) return;

    sendMessage.mutate(
      { data: { message: message.trim() } },
      {
        onSuccess: (newMsg) => {
          setMessage("");
          queryClient.setQueryData(
            getGetChatMessagesQueryKey({ limit: 50 }),
            (old: any) => {
              if (Array.isArray(old)) return [...old, newMsg].slice(-50);
              return [newMsg];
            }
          );
        }
      }
    );
  };

  const handleTip = () => {
    const amount = parseFloat(tipAmount);
    if (!tipUsername.trim() || isNaN(amount) || amount <= 0) {
      toast({ title: "Invalid input", description: "Enter a valid username and amount", variant: "destructive" });
      return;
    }

    tipUser.mutate(
      { data: { recipientUsername: tipUsername.trim(), amount } },
      {
        onSuccess: (msg) => {
          toast({ title: "Tip sent!", description: `You tipped ${tipUsername} $${amount.toFixed(2)}` });
          setTipOpen(false);
          setTipUsername("");
          setTipAmount("");
          queryClient.invalidateQueries({ queryKey: getGetChatMessagesQueryKey({ limit: 50 }) });
        },
        onError: (err: any) => {
          toast({ title: "Tip failed", description: err?.message || "Failed to send tip", variant: "destructive" });
        }
      }
    );
  };

  const handleRain = () => {
    const amount = parseFloat(rainAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: "Invalid amount", description: "Enter a valid amount to rain", variant: "destructive" });
      return;
    }

    sendRain.mutate(
      { data: { totalAmount: amount } },
      {
        onSuccess: (msg) => {
          toast({ title: "Rain sent!", description: `You rained $${amount.toFixed(2)} on active users!` });
          setRainOpen(false);
          setRainAmount("");
          queryClient.invalidateQueries({ queryKey: getGetChatMessagesQueryKey({ limit: 50 }) });
        },
        onError: (err: any) => {
          toast({ title: "Rain failed", description: err?.message || "No active users or insufficient balance", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {!hideHeader && (
        <div className="px-4 py-3 border-b border-border flex items-center gap-2 flex-shrink-0">
          <MessageSquare className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-white text-sm">Live Chat</h2>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-muted-foreground">Live</span>
          </div>
        </div>
      )}

      <ScrollArea ref={scrollRef} className="flex-1">
        <div className="p-3">
          {isLoading && messages.length === 0 ? (
            <div className="flex justify-center p-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isTip = msg.type === "tip";
                const isRain = msg.type === "rain";
                const isSystem = isTip || isRain;

                return (
                  <div key={msg.id} className="group">
                    {isSystem ? (
                      <div>
                        {isTip && <TipBadge metadata={msg.metadata} />}
                        {isRain && <RainBadge metadata={msg.metadata} />}
                      </div>
                    ) : (
                      <div className="flex gap-2.5 text-sm">
                        <Avatar className="w-7 h-7 flex-shrink-0 mt-0.5">
                          <AvatarImage src={msg.avatarUrl || ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                            {msg.username.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                            <span className="font-semibold text-white text-[13px] leading-none">{msg.username}</span>
                            {msg.vipTier && msg.vipTier !== "bronze" && (
                              <Badge className="text-[9px] py-0 px-1 h-3.5 bg-amber-500/15 text-amber-400 border-amber-500/25 font-bold uppercase">
                                {msg.vipTier}
                              </Badge>
                            )}
                            <span className="text-[10px] text-muted-foreground/60 ml-auto tabular-nums">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-muted-foreground text-[13px] leading-relaxed break-words">{msg.message}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-border bg-background flex-shrink-0">
        {user ? (
          <div className="p-3 space-y-2">
            {/* Tip & Rain actions */}
            <div className="flex gap-1.5">
              <Dialog open={tipOpen} onOpenChange={setTipOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 h-7 text-xs gap-1.5 border-border text-muted-foreground hover:text-primary hover:border-primary/40">
                    <Gift className="w-3 h-3" /> Tip
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-sm bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Gift className="w-4 h-4 text-primary" /> Tip a Player
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Username</Label>
                      <Input
                        value={tipUsername}
                        onChange={e => setTipUsername(e.target.value)}
                        placeholder="Enter username..."
                        className="bg-background border-border h-10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Amount (USD)</Label>
                      <Input
                        value={tipAmount}
                        onChange={e => setTipAmount(e.target.value)}
                        placeholder="0.00"
                        type="number"
                        min="0.01"
                        step="0.01"
                        className="bg-background border-border h-10"
                      />
                      <div className="flex gap-1.5 mt-1">
                        {[1, 5, 10, 25].map(amt => (
                          <button
                            key={amt}
                            onClick={() => setTipAmount(String(amt))}
                            className="flex-1 text-xs py-1 rounded border border-border text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                          >
                            ${amt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button
                      onClick={handleTip}
                      disabled={tipUser.isPending}
                      className="w-full bg-primary text-primary-foreground font-semibold h-10"
                    >
                      {tipUser.isPending ? "Sending..." : `Send Tip`}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={rainOpen} onOpenChange={setRainOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 h-7 text-xs gap-1.5 border-border text-muted-foreground hover:text-indigo-400 hover:border-indigo-400/40">
                    <CloudRain className="w-3 h-3" /> Rain
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-sm bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <CloudRain className="w-4 h-4 text-indigo-400" /> Make It Rain
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-2">
                    <p className="text-sm text-muted-foreground">
                      Distribute funds equally among all users who have chatted in the last 5 minutes.
                    </p>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Total Amount (USD)</Label>
                      <Input
                        value={rainAmount}
                        onChange={e => setRainAmount(e.target.value)}
                        placeholder="0.00"
                        type="number"
                        min="1"
                        step="1"
                        className="bg-background border-border h-10"
                      />
                      <div className="flex gap-1.5 mt-1">
                        {[10, 25, 50, 100].map(amt => (
                          <button
                            key={amt}
                            onClick={() => setRainAmount(String(amt))}
                            className="flex-1 text-xs py-1 rounded border border-border text-muted-foreground hover:text-indigo-400 hover:border-indigo-400/40 transition-colors"
                          >
                            ${amt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button
                      onClick={handleRain}
                      disabled={sendRain.isPending}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-10"
                    >
                      {sendRain.isPending ? "Sending Rain..." : "Make It Rain!"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <form onSubmit={handleSend} className="flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Send a message..."
                className="bg-card border-border h-9 text-sm focus-visible:ring-primary/50"
                disabled={sendMessage.isPending}
                maxLength={500}
              />
              <Button 
                type="submit" 
                size="icon" 
                className="bg-primary text-primary-foreground hover:bg-primary/90 flex-shrink-0 h-9 w-9"
                disabled={sendMessage.isPending || !message.trim()}
              >
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        ) : (
          <div className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Log in to chat</p>
            <p className="text-xs text-muted-foreground/60">Join the conversation with other players</p>
          </div>
        )}
      </div>
    </div>
  );
}
