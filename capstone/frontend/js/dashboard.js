const API_URL = window.APP_CONFIG.API_BASE_URL;

function showLoading() {
    const loadingState = document.getElementById("loadingState");
    const dashboardContent = document.getElementById("dashboardContent");
    const rightProgressPanel = document.getElementById("rightProgressPanel");
    const errorAlert = document.getElementById("errorAlert");

    if (loadingState) {
        loadingState.classList.remove("hidden");
    }
    if (dashboardContent) {
        dashboardContent.classList.add("hidden");
    }
    if (rightProgressPanel) {
        rightProgressPanel.classList.add("hidden");
    }
    if (errorAlert) {
        errorAlert.classList.add("hidden");
    }
}

function showDashboard() {
    const loadingState = document.getElementById("loadingState");
    const dashboardContent = document.getElementById("dashboardContent");
    const rightProgressPanel = document.getElementById("rightProgressPanel");

    if (loadingState) {
        loadingState.classList.add("hidden");
    }
    if (dashboardContent) {
        dashboardContent.classList.remove("hidden");
    }
    if (rightProgressPanel) {
        rightProgressPanel.classList.remove("hidden");
    }
}

function showError(message) {
    const loadingState = document.getElementById("loadingState");
    const rightProgressPanel = document.getElementById("rightProgressPanel");
    const alert = document.getElementById("errorAlert");

    if (loadingState) {
        loadingState.classList.add("hidden");
    }
    if (rightProgressPanel) {
        rightProgressPanel.classList.add("hidden");
    }
    if (alert) {
        alert.innerText = message;
        alert.classList.remove("hidden");
    }
}

function formatPredictedAt(value) {
    if (!value) {
        return "Not available";
    }

    const date = new Date(value);
    return date.toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function getBarWidth(value, maxValue) {
    const numericValue = Number(value) || 0;
    if (numericValue <= 0) {
        return "0%";
    }
    const percent = Math.min(100, Math.max(4, (numericValue / maxValue) * 100));
    return `${percent.toFixed(0)}%`;
}

async function extractApiError(response, routeNotFoundMessage) {
    let errDetail = "";
    try {
        const errBody = await response.json();
        errDetail = errBody?.detail || "";
    } catch (_) {
        // ignore non-JSON error body
    }

    if (response.status === 404 && errDetail === "Student profile not found") {
        return "Student profile is not connected to this account.";
    }
    if (response.status === 404 && errDetail === "Not Found") {
        return routeNotFoundMessage;
    }
    return errDetail || `API error: ${response.status}`;
}

async function loadLearningProfile() {
    showLoading();

    const {
        data: { session }
    } = await supabaseClient.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        return;
    }

    const userEmailEl = document.getElementById("userEmail");
    const userAvatarEl = document.getElementById("userAvatar");

    if (userEmailEl) {
        userEmailEl.innerText = session.user.email;
    }

    if (userAvatarEl && session.user.email) {
        userAvatarEl.innerText = session.user.email.charAt(0).toUpperCase();
    }

    try {
        const response = await fetch(`${API_URL}/me/learning-profile`, {
            headers: {
                Authorization: `Bearer ${session.access_token}`
            }
        });

        if (response.status === 401) {
            await supabaseClient.auth.signOut();
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                await extractApiError(
                    response,
                    "Endpoint /me/learning-profile belum ditemukan di server backend."
                )
            );
        }

        const data = await response.json();

        renderActivity(data.activity);
        renderLearningProfile(data.learning_profile);

        showDashboard();
    } catch (error) {
        console.error(error);
        if (error.name === "TypeError" && error.message.includes("fetch")) {
            showError("Tidak dapat terhubung ke server backend. Pastikan server backend berjalan di port yang benar (misal port 8000/8080).");
        } else {
            showError(error.message || "Failed to load learning profile.");
        }
    }
}

function renderActivity(activity) {
    const completionRate = Number(activity.completion_rate) || 0;
    const quizScore = Number(activity.quiz_scores) || 0;
    const videosWatched = Number(activity.number_of_videos_watched) || 0;
    const quizzesTaken = Number(activity.number_of_quizzes_taken) || 0;
    const maxQuizzes = Math.max(10, quizzesTaken);

    const completionRateEl = document.getElementById("completionRate");
    const completionRateBarEl = document.getElementById("completionRateBar");
    const progressTextEl = document.getElementById("progressText");
    const progressBarEl = document.getElementById("progressBar");
    const quizScoreEl = document.getElementById("quizScore");
    const quizScoreBarEl = document.getElementById("quizScoreBar");
    const videosWatchedEl = document.getElementById("videosWatched");
    const videosWatchedBarEl = document.getElementById("videosWatchedBar");
    const quizzesTakenEl = document.getElementById("quizzesTaken");
    const quizzesTakenBarEl = document.getElementById("quizzesTakenBar");

    const recentMilestoneStatusEl = document.getElementById("recentMilestoneStatus");
    const recentQuizMetaEl = document.getElementById("recentQuizMeta");
    const recentQuizScoreEl = document.getElementById("recentQuizScore");
    const recentVideosCountEl = document.getElementById("recentVideosCount");
    const activityStatusBadgeEl = document.getElementById("activityStatusBadge");

    if (completionRateEl) completionRateEl.innerText = `${completionRate}%`;
    if (completionRateBarEl) completionRateBarEl.style.width = getBarWidth(completionRate, 100);

    if (progressTextEl) progressTextEl.innerText = `${completionRate}%`;
    if (progressBarEl) {
        progressBarEl.style.width = getBarWidth(completionRate, 100);
        const progressWrapper = progressBarEl.parentElement;
        if (progressWrapper) {
            progressWrapper.setAttribute("aria-valuenow", completionRate);
        }
    }

    if (quizScoreEl) quizScoreEl.innerText = `${quizScore} pt`;
    if (quizScoreBarEl) quizScoreBarEl.style.width = getBarWidth(quizScore, 100);

    if (videosWatchedEl) videosWatchedEl.innerText = videosWatched;
    if (videosWatchedBarEl) videosWatchedBarEl.style.width = getBarWidth(videosWatched, 20);

    if (quizzesTakenEl) quizzesTakenEl.innerText = `${quizzesTaken} of ${maxQuizzes}`;
    if (quizzesTakenBarEl) quizzesTakenBarEl.style.width = getBarWidth(quizzesTaken, maxQuizzes);

    if (recentMilestoneStatusEl) {
        recentMilestoneStatusEl.innerText = completionRate >= 100 ? "Completed" : "Enrolled";
    }
    if (recentQuizMetaEl) {
        recentQuizMetaEl.innerText = `${quizzesTaken} of ${maxQuizzes} evaluations · ${quizzesTaken > 0 ? "Completed" : "Pending"}`;
    }
    if (recentQuizScoreEl) {
        recentQuizScoreEl.innerText = `${quizScore} pt`;
    }
    if (recentVideosCountEl) {
        recentVideosCountEl.innerText = `${videosWatched} ${videosWatched === 1 ? "lesson" : "lessons"}`;
    }
    if (activityStatusBadgeEl) {
        const timeSpent = Number(activity.time_spent_on_course) || 0;
        activityStatusBadgeEl.innerText = timeSpent > 0 ? `Today: Active (${timeSpent} hrs)` : "Today: Active";
    }
}

function renderLearningProfile(profile) {
    const learningTypeEl = document.getElementById("learningType");
    const confidenceEl = document.getElementById("confidence");
    const descriptionEl = document.getElementById("description");
    const predictedAtEl = document.getElementById("predictedAt");

    if (learningTypeEl) learningTypeEl.innerText = profile.learning_type;
    if (confidenceEl) {
        const percent = (profile.confidence * 100).toFixed(0);
        confidenceEl.innerHTML = `
            <svg class="w-3.5 h-3.5 text-ontime-teal-100" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
            </svg>
            <span>${percent}% Confidence</span>
        `;
    }
    if (descriptionEl) descriptionEl.innerText = profile.description;
    if (predictedAtEl) predictedAtEl.innerText = formatPredictedAt(profile.predicted_at);
}

function setRefreshLoading(isLoading) {
    const refreshBtn = document.getElementById("refreshAnalysisBtn");
    const refreshIcon = document.getElementById("refreshAnalysisIcon");
    const refreshText = document.getElementById("refreshAnalysisText");
    const descriptionEl = document.getElementById("description");
    const predictedAtEl = document.getElementById("predictedAt");

    if (refreshBtn) refreshBtn.disabled = isLoading;
    if (refreshIcon) refreshIcon.classList.toggle("animate-spin", isLoading);
    if (refreshText) refreshText.innerText = isLoading ? "Generating..." : "Refresh Analysis";
    if (descriptionEl) descriptionEl.classList.toggle("opacity-60", isLoading);
    if (predictedAtEl) predictedAtEl.classList.toggle("opacity-60", isLoading);
}

function showInlineError(message) {
    const alert = document.getElementById("errorAlert");
    if (alert) {
        alert.innerText = message;
        alert.classList.remove("hidden");
    }
}

function clearInlineError() {
    const alert = document.getElementById("errorAlert");
    if (alert) {
        alert.classList.add("hidden");
        alert.innerText = "";
    }
}

async function refreshLearningAnalysis() {
    clearInlineError();
    setRefreshLoading(true);

    const {
        data: { session }
    } = await supabaseClient.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/me/learning-profile/refresh`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${session.access_token}`
            }
        });

        if (response.status === 401) {
            await supabaseClient.auth.signOut();
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                await extractApiError(
                    response,
                    "Endpoint refresh belum aktif di server backend. Silakan restart server backend (uvicorn)."
                )
            );
        }

        const data = await response.json();

        renderActivity(data.activity);
        renderLearningProfile(data.learning_profile);
    } catch (error) {
        console.error(error);
        if (error.name === "TypeError" && error.message.includes("fetch")) {
            showInlineError("Tidak dapat terhubung ke server backend. Pastikan server backend berjalan di port yang benar (misal port 8000/8080).");
        } else {
            showInlineError(error.message || "Failed to refresh learning analysis.");
        }
    } finally {
        setRefreshLoading(false);
    }
}

async function logout() {
    await supabaseClient.auth.signOut();
    window.location.href = "login.html";
}

document.addEventListener("DOMContentLoaded", loadLearningProfile);
