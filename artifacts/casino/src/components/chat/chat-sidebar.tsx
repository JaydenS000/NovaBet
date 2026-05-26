import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { 
  useGetChatMessages, 
  useSendChatMessage,
  getGetChatMessagesQueryKey 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, MessageSquare } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface ChatSidebarProps {
  hideHeader?: boolean;
}

export function ChatSidebar({ hideHeader }: ChatSidebarProps = {}) {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useGetChatMessages(
    { limit: 50 },
    { 
      query: { 
        queryKey: getGetChatMessagesQueryKey({ limit: 50 }),
        refetchInterval: 3000 // Poll every 3s
      } 
    }
  );

  const sendMessage = useSendChatMessage();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user) return;

    sendMessage.mutate(
      { data: { message: message.trim() } },
      {
        onSuccess: (newMsg) => {
          setMessage("");
          // Optimistic update
          queryClient.setQueryData(
            getGetChatMessagesQueryKey({ limit: 50 }),
            (old: any) => {
              if (Array.isArray(old)) {
                return [newMsg, ...old].slice(0, 50);
              }
              return [newMsg];
            }
          );
        }
      }
    );
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {!hideHeader && (
        <div className="p-4 border-b border-border flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-white">Live Chat</h2>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-muted-foreground">Active</span>
          </div>
        </div>
      )}

      <ScrollArea ref={scrollRef} className="flex-1 p-4">
        {isLoading && messages.length === 0 ? (
          <div className="flex justify-center p-4">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4 flex flex-col-reverse">
            {messages.map((msg) => (
              <div key={msg.id} className="flex gap-3 text-sm">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarImage src={msg.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {msg.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-white">{msg.username}</span>
                    {msg.vipTier && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-accent bg-accent/10 px-1.5 py-0.5 rounded">
                        {msg.vipTier}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-muted-foreground break-words">{msg.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 border-t border-border bg-background">
        {user ? (
          <form onSubmit={handleSend} className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              className="bg-card border-border focus-visible:ring-primary"
              disabled={sendMessage.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex-shrink-0"
              disabled={sendMessage.isPending || !message.trim()}
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        ) : (
          <div className="text-center p-3 rounded-md bg-muted/50 border border-border">
            <p className="text-sm text-muted-foreground mb-2">Log in to chat with other players</p>
          </div>
        )}
      </div>
    </div>
  );
}
