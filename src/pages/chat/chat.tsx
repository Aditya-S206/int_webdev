import { ChatInput } from "@/components/custom/chatinput";
import { PreviewMessage, ThinkingMessage } from "../../components/custom/message";
import { useScrollToBottom } from '@/components/custom/use-scroll-to-bottom';
import { useState, useRef } from "react";
import { message } from "../../interfaces/interfaces"
import { Overview } from "@/components/custom/overview";
import { Header } from "@/components/custom/header";
import {v4 as uuidv4} from 'uuid';
import { recognizeSpeech } from "../../lib/speech";

//const socket = new WebSocket("ws://localhost:8090"); //change to your websocket endpoint

// get the device (instance)'s websocket endpoint
//const proto = window.location.protocol === "https:" ? "wss" : "ws";
//const host = window.location.hostname;
//const socket = new WebSocket(`${proto}://${host}:8090`);

export function Chat() {
  const [messagesContainerRef, messagesEndRef] = useScrollToBottom<HTMLDivElement>();
  const [messages, setMessages] = useState<message[]>([]);
  const [question, setQuestion] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const messageHandlerRef = useRef<((event: MessageEvent) => void) | null>(null);

  const cleanupMessageHandler = () => {
  messageHandlerRef.current = null;
};
async function handleVoiceInput() {
  try {
    const spokenText = await recognizeSpeech(); 

    if (!spokenText.trim()) {
      return;
    }

    handleSubmit(spokenText);
  } catch (err) {
    console.error(err);
  }
}

async function handleSubmit(text?: string) {
  if (isLoading) return;

  const messageText = text || question;
  setIsLoading(true);
  cleanupMessageHandler();
  
  const traceId = uuidv4();
  setMessages(prev => [...prev, { content: messageText, role: "user", id: traceId }]);
  setQuestion("");

try {
  console.log("Sending request");
  const backendUrl = import.meta.env.VITE_API_URL || "";
  const response = await fetch(
    `${backendUrl}/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: messageText,
      }),
    }
  );
  console.log("Response recived");

  const data = await response.json();

  setMessages(prev => [
    ...prev,
    {
      content: data.response,
      role: "assistant",
      id: uuidv4(),
    },
  ]);

  setIsLoading(false);

} catch (error) {
  console.error("Fetch error:", error);
  setIsLoading(false);
}
}

  return (
    <div className="flex flex-col min-w-0 h-dvh bg-background">
      <Header/>
      <div className="flex flex-col min-w-0 gap-6 flex-1 overflow-y-scroll pt-4" ref={messagesContainerRef}>
        {messages.length == 0 && <Overview />}
        {messages.map((message, index) => (
          <PreviewMessage key={index} message={message} />
        ))}
        {isLoading && <ThinkingMessage />}
        <div ref={messagesEndRef} className="shrink-0 min-w-[24px] min-h-[24px]"/>
      </div>
      <div className="flex mx-auto px-4 bg-background pb-4 md:pb-6 gap-2 w-full md:max-w-3xl">
        <ChatInput  
          question={question}
          setQuestion={setQuestion}
          onSubmit={handleSubmit}
          onVoiceInput={handleVoiceInput}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};
