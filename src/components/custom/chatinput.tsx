import { Textarea } from "../ui/textarea";
import { cx } from 'classix';
import { Button } from "../ui/button";
import { ArrowUpIcon, MicIcon, PaperclipIcon, LoaderIcon } from "./icons"
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useState, useRef } from 'react';

interface ChatInputProps {
    question: string;
    setQuestion: (question: string) => void;
    onSubmit: (text?: string) => void;
    onVoiceInput: ()=> void;
    isLoading: boolean;
}

const suggestedActions = [
    {
        title: 'What is Microsoft Azure?',
        label: '',
        action: 'What is Microsoft Azure?',
    },
    {
        title: 'What is Copilot Studio',
        label: '',
        action: 'What is Copilot Studio',
    },
];

export const ChatInput = ({ question, setQuestion, onSubmit,onVoiceInput, isLoading }: ChatInputProps) => {
    const [showSuggestions, setShowSuggestions] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file extension
        const allowedExtensions = ['.pdf', '.docx', '.txt'];
        const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
        if (!allowedExtensions.includes(fileExtension)) {
            toast.error("Invalid file type. Only .pdf, .docx, and .txt files are allowed.");
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        setIsUploading(true);

        try {
            const backendUrl = import.meta.env.VITE_API_URL || "";
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch(`${backendUrl}/upload-document`, {
                method: "POST",
                body: formData,
            });

            if (response.ok) {
                toast.success("Document uploaded successfully. Indexing has started.");
            } else {
                const errData = await response.json().catch(() => ({}));
                toast.error(errData.detail || "Failed to upload document. Please try again.");
            }
        } catch (error) {
            console.error("Upload error:", error);
            toast.error("An error occurred during upload. Please try again.");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    return(
    <div className="relative w-full flex flex-col gap-4">
        {showSuggestions && (
            <div className="hidden md:grid sm:grid-cols-2 gap-2 w-full">
                {suggestedActions.map((suggestedAction, index) => (
                    <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ delay: 0.05 * index }}
                    key={index}
                    className={index > 1 ? 'hidden sm:block' : 'block'}
                    >
                        <Button
                            variant="ghost"
                            onClick={ () => {
                                const text = suggestedAction.action;
                                onSubmit(text);
                                setShowSuggestions(false);
                            }}
                            className="text-left border rounded-xl px-4 py-3.5 text-sm flex-1 gap-1 sm:flex-col w-full h-auto justify-start items-start"
                        >
                            <span className="font-medium">{suggestedAction.title}</span>
                            <span className="text-muted-foreground">
                            {suggestedAction.label}
                            </span>
                        </Button>
                    </motion.div>
                ))}
            </div>
        )}
        <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept=".pdf,.docx,.txt"
        tabIndex={-1}
        />

        <Textarea
        placeholder="Send a message..."
        className={cx(
            'min-h-[24px] max-h-[calc(75dvh)] overflow-hidden resize-none rounded-xl text-base bg-muted',
        )}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();

                if (isLoading) {
                    toast.error('Please wait for the model to finish its response!');
                } else {
                    setShowSuggestions(false);
                    onSubmit();
                }
            }
        }}
        rows={3}
        autoFocus
        />

        <Button 
            className="rounded-full p-1.5 h-fit absolute bottom-2 right-[88px] m-0.5 border dark:border-zinc-600"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
        >
            {isUploading ? (
                <span className="animate-spin flex items-center justify-center">
                    <LoaderIcon size={14} />
                </span>
            ) : (
                <PaperclipIcon size={14} />
            )}
        </Button>

        <Button
    className="rounded-full p-1.5 h-fit absolute bottom-2 right-12 m-0.5 border dark:border-zinc-600"
    onClick={onVoiceInput}
>
    <MicIcon size={14} />
</Button>

<Button 
    className="rounded-full p-1.5 h-fit absolute bottom-2 right-2 m-0.5 border dark:border-zinc-600"
    onClick={() => onSubmit(question)}
    disabled={question.length === 0}
>
    <ArrowUpIcon size={14} />
</Button>
    </div>
    );
}