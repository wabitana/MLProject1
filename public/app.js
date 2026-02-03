async function upload() {
  const file = document.getElementById("pdf").files[0];

  if (!file) {
    alert("Please select a PDF file first.");
    return;
  }

  const formData = new FormData();
  formData.append("pdf", file);

  await fetch("/upload", {
    method: "POST",
    body: formData
  });

  alert("PDF uploaded successfully!");
}

async function ask() {
  const question = document.getElementById("question").value;

  if (!question) {
    alert("Please enter a question.");
    return;
  }

  const res = await fetch("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question })
  });

  const data = await res.json();

  document.getElementById("answer").innerText =
    data.answer || "No response from server.";
}
