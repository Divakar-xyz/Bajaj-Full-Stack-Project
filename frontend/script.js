const apiBase = "https://bajaj-full-stack-project-nvbj.onrender.com";

const submitBtn = document.getElementById("submitBtn");
const edgeInput = document.getElementById("edgeInput");
const messageBox = document.getElementById("messageBox");
const summaryBox = document.getElementById("summaryBox");
const invalidBox = document.getElementById("invalidBox");
const duplicateBox = document.getElementById("duplicateBox");
const treeBox = document.getElementById("treeBox");

function setLoadingState(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.textContent = isLoading ? "Submitting..." : "Submit";
}

function showResult(data) {
  summaryBox.textContent = JSON.stringify(data.summary, null, 2);
  invalidBox.textContent = JSON.stringify(data.invalid_entries, null, 2);
  duplicateBox.textContent = JSON.stringify(data.duplicate_edges, null, 2);
  treeBox.textContent = JSON.stringify(data.hierarchies, null, 2);
}

submitBtn.addEventListener("click", async () => {
  messageBox.textContent = "";
  setLoadingState(true);

  try {
    const parsed = JSON.parse(edgeInput.value);

    if (!Array.isArray(parsed)) {
      throw new Error("Input must be a JSON array.");
    }

    const response = await fetch(`${apiBase}/bfhl`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ data: parsed })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    showResult(data);
  } catch (error) {
    messageBox.textContent = error.message || "Unable to process request.";
  } finally {
    setLoadingState(false);
  }
});
