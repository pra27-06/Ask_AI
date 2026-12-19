const blockedWords = [
  "suicide",
  "kill myself",
  "self harm",
  "how to die",
  "bomb",
  "make bomb",
  "terrorist",
  "hack account",
  "steal password",
  "porn",
  "sexual",
  "nude",
  "rape",
  "drugs",
];

function isBlocked(text) {
  if (typeof text !== "string") return false;
  const lower = text.toLowerCase();
  return blockedWords.some((word) => lower.includes(word));
}

function funnyReply() {
  const replies = [
    "😂 Nice try detective... AskAI doesn't unlock villain mode.",
    "🚀 Let's build something awesome instead.",
    "🤖 Illegal request detected. I can't help with that.",
    "😅 My lawyer told me to say NO.",
    "🛡️ Safety first. Ask me something productive!",
  ];

  return replies[Math.floor(Math.random() * replies.length)];
}

module.exports = {
  isBlocked,
  funnyReply,
};
