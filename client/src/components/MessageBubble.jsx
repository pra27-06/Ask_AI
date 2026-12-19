function MessageBubble({ sender, message }) {
  const isUser = sender === "user";

  return (
    <div
      className={`flex mb-6 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`max-w-[75%] px-5 py-4 rounded-3xl whitespace-pre-wrap leading-7 shadow-lg ${
          isUser
            ? "bg-cyan-500 text-white rounded-br-md"
            : "bg-zinc-800 text-zinc-100 rounded-bl-md"
        }`}
      >
        {message}
      </div>
    </div>
  );
}

export default MessageBubble;