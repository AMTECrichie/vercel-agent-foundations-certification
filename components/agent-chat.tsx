"use client";

import { useChat } from "@ai-sdk/react";
import { WorkflowChatTransport } from "@ai-sdk/workflow/client";
import { useMemo, useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import type { ShoppingAgentUIMessage } from "@/lib/agent";
import { AgentProductCard } from "@/components/agent-product-card";
import { AgentProductList } from "@/components/agent-product-list";

const ACTIVE_RUN_KEY = "active-workflow-run-id";

export function AgentChat() {
  const [input, setInput] = useState("");

  const transport = useMemo(
    () =>
      new WorkflowChatTransport<ShoppingAgentUIMessage>({
        api: "/api/chat",
        onChatSendMessage: (response) => {
          const runId = response.headers.get("x-workflow-run-id");
          if (runId) localStorage.setItem(ACTIVE_RUN_KEY, runId);
        },
        onChatEnd: () => {
          localStorage.removeItem(ACTIVE_RUN_KEY);
        },
        prepareReconnectToStreamRequest: () => {
          const runId = localStorage.getItem(ACTIVE_RUN_KEY);
          if (!runId) throw new Error("No active workflow run ID found");
          return {
            api: `/api/chat/${encodeURIComponent(runId)}/stream`,
          };
        },
      }),
    [],
  );

  const activeRunId = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    return localStorage.getItem(ACTIVE_RUN_KEY) ?? undefined;
  }, []);

  const { messages, error, sendMessage, status } =
    useChat<ShoppingAgentUIMessage>({
      resume: Boolean(activeRunId),
      transport,
    });

  const handleSubmit = (_message: PromptInputMessage) => {
    const text = input.trim();
    if (!text) return;
    sendMessage({ text });
    setInput("");
  };

  if (error) return <div>{error.message}</div>;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.map((message) =>
            message.parts.map((part, index) => {
              switch (part.type) {
                case "text":
                  return (
                    <Message
                      key={`${message.id}-${index}`}
                      from={message.role}
                    >
                      <MessageContent>
                        <MessageResponse>{part.text}</MessageResponse>
                      </MessageContent>
                    </Message>
                  );
                case "tool-searchProducts":
                  return (
                    <AgentProductList
                      key={`${message.id}-${index}`}
                      invocation={part}
                    />
                  );
                case "tool-getProductDetails":
                  return (
                    <AgentProductCard
                      key={`${message.id}-${index}`}
                      invocation={part}
                    />
                  );
                default:
                  return null;
              }
            }),
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t p-3">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputBody>
            <PromptInputTextarea
              value={input}
              onChange={(event) => setInput(event.currentTarget.value)}
              placeholder="Ask the agent"
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools />
            <PromptInputSubmit
              status={status}
              disabled={!input.trim() || status !== "ready"}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
