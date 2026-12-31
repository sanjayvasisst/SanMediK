
const API_BASE = "https://sanmedik.onrender.com";

// Current uploaded report session
let activeReportId = null;
let selectedFile = null;
let isLoading = false;


// Elements
const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");

const uploadBtn = document.getElementById("uploadBtn");
const removeFileBtn = document.getElementById("removeFileBtn");

const selectedFileBox = document.getElementById("selectedFile");
const selectedFileName = document.getElementById("selectedFileName");
const selectedFileSize = document.getElementById("selectedFileSize");

const uploadProgress = document.getElementById("uploadProgress");
const progressText = document.getElementById("progressText");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");

const uploadSection = document.getElementById("uploadSection");
const reportWorkspace = document.getElementById("reportWorkspace");

const chatMessages = document.getElementById("chatMessages");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");

const activeFileName = document.getElementById("activeFileName");
const activeFileMeta = document.getElementById("activeFileMeta");
const summaryFileName = document.getElementById("summaryFileName");
const pageCount = document.getElementById("pageCount");

const sidebarDocument = document.getElementById("sidebarDocument");

const deleteReportBtn = document.getElementById("deleteReportBtn");
const newReportBtn = document.getElementById("newReportBtn");
const workspaceBtn = document.getElementById("workspaceBtn");

const toast = document.getElementById("toast");


// Toast notification
function showToast(message) {

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3200);
}


// Format file size
function formatFileSize(bytes) {

    if (bytes < 1024) {
        return bytes + " B";
    }

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}


// Validate selected PDF
function validateFile(file) {

    if (!file) {
        return false;
    }

    const isPDF =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
        showToast("Please select a PDF document.");
        return false;
    }

    // Frontend guard: 10 MB
    if (file.size > 10 * 1024 * 1024) {
        showToast("PDF must be smaller than 10 MB.");
        return false;
    }

    if (file.size === 0) {
        showToast("Selected PDF is empty.");
        return false;
    }

    return true;
}


// Display selected file
function selectFile(file) {

    if (!validateFile(file)) {
        return;
    }

    selectedFile = file;

    selectedFileName.textContent = file.name;
    selectedFileSize.textContent = formatFileSize(file.size);

    selectedFileBox.classList.add("visible");

    uploadBtn.disabled = false;

    dropZone.classList.remove("dragging");

    showToast("Medical report selected.");
}


// File selection
fileInput.addEventListener("change", () => {

    const file = fileInput.files[0];

    if (file) {
        selectFile(file);
    }
});


// Drag over
dropZone.addEventListener("dragover", event => {

    event.preventDefault();

    dropZone.classList.add("dragging");
});


// Drag leave
dropZone.addEventListener("dragleave", () => {

    dropZone.classList.remove("dragging");
});


// Drop PDF
dropZone.addEventListener("drop", event => {

    event.preventDefault();

    dropZone.classList.remove("dragging");

    const file = event.dataTransfer.files[0];

    if (file) {
        selectFile(file);
    }
});


// Remove selected file before upload
removeFileBtn.addEventListener("click", event => {

    event.preventDefault();

    selectedFile = null;

    fileInput.value = "";

    selectedFileBox.classList.remove("visible");

    uploadBtn.disabled = true;
});


// Upload progress display
function setProgress(value, message) {

    uploadProgress.classList.add("visible");

    progressFill.style.width = value + "%";

    progressText.textContent = message;

    progressPercent.textContent = value + "%";
}


// Upload PDF to backend
async function uploadReport() {

    if (!selectedFile) {
        showToast("Please select a PDF first.");
        return;
    }

    if (!validateFile(selectedFile)) {
        return;
    }

    uploadBtn.disabled = true;

    uploadBtn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Processing report...';

    setProgress(15, "Uploading document...");

    const formData = new FormData();

    formData.append("file", selectedFile);

    try {

        setProgress(45, "Sending document to SanMediK...");

        const response = await fetch(`${API_BASE}/upload`, {
            method: "POST",
            body: formData
        });

        setProgress(75, "Processing and indexing report...");

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Upload failed.");
        }

        activeReportId = data.report_id;

        setProgress(100, "Report successfully processed");

        // Update workspace information
        activeFileName.textContent = data.filename;

        activeFileMeta.textContent =
            "Your report is uploaded and ready for exploration.";

        summaryFileName.textContent = data.filename;

        pageCount.textContent =
            data.pages ?? "Ready";

        // Update sidebar
        sidebarDocument.innerHTML = "";

        const iconBox = document.createElement("div");
        iconBox.className = "placeholder-icon";

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-file-pdf";

        iconBox.appendChild(icon);

        const fileInfo = document.createElement("div");

        const fileTitle = document.createElement("strong");
        fileTitle.textContent = data.filename;

        const fileStatus = document.createElement("small");
        fileStatus.textContent = "Uploaded · Indexed";

        fileInfo.append(fileTitle, fileStatus);

        sidebarDocument.append(iconBox, fileInfo);

        // Switch from upload page to report workspace
        uploadSection.classList.add("hidden");

        reportWorkspace.classList.remove("hidden");

        deleteReportBtn.disabled = false;

        document.getElementById("pageTitle").textContent =
            "Explore your medical report.";

        showToast("Your report is ready for analysis.");

        questionInput.focus();

    } catch (error) {

        showToast(error.message);

        uploadProgress.classList.remove("visible");

    } finally {

        uploadBtn.disabled = false;

        uploadBtn.innerHTML =
            '<span>Analyze my report</span>' +
            '<i class="fa-solid fa-arrow-right"></i>';
    }
}


uploadBtn.addEventListener("click", uploadReport);


// Add chat message
function addMessage(text, sender, pages = []) {

    const message = document.createElement("div");

    message.className = `message ${sender}`;

    const meta = document.createElement("div");

    meta.className = "message-meta";

    const icon = document.createElement("i");

    icon.className = sender === "assistant"
        ? "fa-solid fa-star-of-life"
        : "fa-solid fa-user";

    const name = document.createElement("span");

    name.textContent = sender === "assistant"
        ? "SanMediK AI"
        : "You";

    meta.append(icon, name);

    const bubble = document.createElement("div");

    bubble.className = "message-bubble";

    // textContent prevents raw HTML from model being injected
    bubble.textContent = text;

    message.append(meta, bubble);

    // Retrieved source pages
    if (sender === "assistant" && pages.length > 0) {

        const sourceRow = document.createElement("div");

        sourceRow.className = "source-row";

        const sourceLabel = document.createElement("span");

        sourceLabel.className = "source-label";

        sourceLabel.textContent = "Retrieved sources:";

        sourceRow.appendChild(sourceLabel);

        pages.forEach(page => {

            const badge = document.createElement("span");

            badge.className = "source-badge";

            badge.textContent = `Page ${page}`;

            sourceRow.appendChild(badge);
        });

        message.appendChild(sourceRow);
    }

    // Copy answer button
    if (sender === "assistant") {

        const actions = document.createElement("div");

        actions.className = "message-actions";

        const copyBtn = document.createElement("button");

        copyBtn.innerHTML =
            '<i class="fa-regular fa-copy"></i> Copy answer';

        copyBtn.addEventListener("click", async () => {

            try {
                await navigator.clipboard.writeText(text);
                showToast("Answer copied.");
            } catch {
                showToast("Unable to copy answer.");
            }
        });

        actions.appendChild(copyBtn);

        message.appendChild(actions);
    }

    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}


// Loading animation
function showTyping() {

    const message = document.createElement("div");

    message.className = "message assistant";

    message.id = "typingIndicator";

    const meta = document.createElement("div");

    meta.className = "message-meta";

    const icon = document.createElement("i");

    icon.className = "fa-solid fa-star-of-life";

    const label = document.createElement("span");

    label.textContent = "SanMediK is exploring your report...";

    meta.append(icon, label);

    const typing = document.createElement("div");

    typing.className = "typing-indicator";

    for (let i = 0; i < 3; i++) {

        typing.appendChild(document.createElement("span"));
    }

    message.append(meta, typing);

    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}


// Remove loading
function removeTyping() {

    const indicator = document.getElementById("typingIndicator");

    if (indicator) {
        indicator.remove();
    }
}


// Ask the RAG backend

async function askQuestion(question) {

    question = question.trim();

    if (!activeReportId) {
        showToast("Upload a medical report before asking questions.");
        return;
    }

    if (!question || isLoading) {
        return;
    }

    isLoading = true;
    sendBtn.disabled = true;

    addMessage(question, "user");

    questionInput.value = "";
    questionInput.style.height = "auto";

    showTyping();

    try {

        const payload = {
            report_id: activeReportId,
            question: question
        };

        console.log("ASK PAYLOAD:", payload);

        const response = await fetch(`${API_BASE}/ask`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        console.log("ASK STATUS:", response.status);
        console.log("ASK RESPONSE:", data);

        removeTyping();

        if (!response.ok) {

            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : JSON.stringify(data.detail, null, 2);

            throw new Error(errorMessage);
        }

        addMessage(
            data.answer,
            "assistant",
            data.source_pages || []
        );

    } catch (error) {

        removeTyping();

        console.error("Ask Error:", error);

        addMessage(
            "I couldn't process your question.\n\n" +
            error.message,
            "assistant"
        );

    } finally {

        isLoading = false;
        sendBtn.disabled = false;
        questionInput.focus();
    }
}


// Send button
sendBtn.addEventListener("click", () => {

    askQuestion(questionInput.value);
});


// Enter to send
questionInput.addEventListener("keydown", event => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        askQuestion(questionInput.value);
    }
});


// Auto-expand textarea
questionInput.addEventListener("input", () => {

    questionInput.style.height = "auto";

    questionInput.style.height =
        Math.min(questionInput.scrollHeight, 120) + "px";
});


// Suggested questions
document.querySelectorAll("[data-question]").forEach(button => {

    button.addEventListener("click", () => {

        const question = button.dataset.question;

        askQuestion(question);
    });
});


// Reset workspace
function resetWorkspace() {

    activeReportId = null;

    selectedFile = null;

    fileInput.value = "";

    selectedFileBox.classList.remove("visible");

    uploadProgress.classList.remove("visible");

    uploadBtn.disabled = true;

    uploadSection.classList.remove("hidden");

    reportWorkspace.classList.add("hidden");

    deleteReportBtn.disabled = true;

    document.getElementById("pageTitle").textContent =
        "Your report, understood.";

    sidebarDocument.innerHTML = `
        <div class="placeholder-icon">
            <i class="fa-regular fa-file-pdf"></i>
        </div>
        <div>
            <strong>No report uploaded</strong>
            <small>Your document will appear here</small>
        </div>
    `;

    chatMessages.innerHTML = "";

    showToast("Workspace reset.");
}


// New report
newReportBtn.addEventListener("click", async () => {

    if (activeReportId) {

        const confirmed = confirm(
            "Start a new report? Your current uploaded report will be deleted."
        );

        if (!confirmed) {
            return;
        }

        await deleteCurrentReport(false);
    }

    resetWorkspace();
});


// Workspace navigation
workspaceBtn.addEventListener("click", () => {

    if (activeReportId) {

        uploadSection.classList.add("hidden");

        reportWorkspace.classList.remove("hidden");

    } else {

        uploadSection.classList.remove("hidden");

        reportWorkspace.classList.add("hidden");
    }
});


// Delete uploaded report
async function deleteCurrentReport(showMessage = true) {

    if (!activeReportId) {
        return;
    }

    try {

        const response = await fetch(
            `${API_BASE}/report/${activeReportId}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.detail || "Unable to delete report.");
        }

        resetWorkspace();

        if (showMessage) {
            showToast("Uploaded report deleted.");
        }

    } catch (error) {

        showToast(error.message);
    }
}


deleteReportBtn.addEventListener("click", async () => {

    if (!activeReportId) {
        return;
    }

    const confirmed = confirm(
        "Delete the uploaded report and clear this workspace?"
    );

    if (confirmed) {
        await deleteCurrentReport();
    }
});
 