async function ask() {
  const question = document.getElementById("question").value;
  const pdf = document.getElementById("pdf").files[0];

  const formData = new FormData();
  formData.append("question", question);
  if (pdf) formData.append("pdf", pdf);

  const res = await fetch("/ask", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  document.getElementById("answer").innerText = data.answer;

  speak(data.answer);
}

// 🎤 Voice input
function startVoice() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
    document.getElementById("question").value =
      event.results[0][0].transcript;
  };

  recognition.start();
}

// 🔊 Voice output
function speak(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  speechSynthesis.speak(utterance);
}
