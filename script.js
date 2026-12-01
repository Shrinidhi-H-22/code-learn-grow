
/* =========================================
   CODEGARDEN - DAILY GROWTH TRACKER
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "codeGardenActivities";

    const form = document.getElementById("activity-form");
    const dateInput = document.getElementById("activity-date");
    const typeInput = document.getElementById("activity-type");
    const noteInput = document.getElementById("activity-note");
    const message = document.getElementById("activity-message");

    const calendar = document.getElementById("contribution-calendar");
    const calendarMonths = document.getElementById("calendar-months");

    const currentStreakElement = document.getElementById("current-streak");
    const longestStreakElement = document.getElementById("longest-streak");
    const totalSessionsElement = document.getElementById("total-sessions");

    const activityList = document.getElementById("activity-list");
    const calendarYear = document.getElementById("calendar-year");

    const today = new Date();

    // Format dates using local calendar dates, avoiding UTC shifts.
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    // Read saved activities safely.
    function getActivities() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            const activities = saved ? JSON.parse(saved) : [];

            return Array.isArray(activities) ? activities : [];
        } catch (error) {
            console.error("Could not read saved activities:", error);
            return [];
        }
    }

    // Save activities to browser storage.
    function saveActivities(activities) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
            return true;
        } catch (error) {
            console.error("Could not save activities:", error);
            return false;
        }
    }

    // Convert date strings into local date objects.
    function parseLocalDate(dateString) {
        const parts = dateString.split("-").map(Number);

        if (
            parts.length !== 3 ||
            !parts[0] ||
            parts[1] < 1 ||
            parts[1] > 12 ||
            parts[2] < 1 ||
            parts[2] > 31
        ) {
            return null;
        }

        const date = new Date(parts[0], parts[1] - 1, parts[2]);

        if (formatDate(date) !== dateString) {
            return null;
        }

        return date;
    }

    // Return the number of days between two dates.
    function daysBetween(firstDate, secondDate) {
        const first = Date.UTC(
            firstDate.getFullYear(),
            firstDate.getMonth(),
            firstDate.getDate()
        );

        const second = Date.UTC(
            secondDate.getFullYear(),
            secondDate.getMonth(),
            secondDate.getDate()
        );

        return Math.round((second - first) / 86400000);
    }

    // Group activities by date.
    function getDailyActivity(activities) {
        const daily = {};

        activities.forEach(activity => {
            if (!activity || typeof activity.date !== "string") {
                return;
            }

            const parsedDate = parseLocalDate(activity.date);

            if (!parsedDate || parsedDate > today) {
                return;
            }

            daily[activity.date] = (daily[activity.date] || 0) + 1;
        });

        return daily;
    }

    // Calculate current and longest streak.
    function calculateStreaks(dailyActivity) {
        const activeDates = Object.keys(dailyActivity)
            .filter(date => dailyActivity[date] > 0)
            .sort();

        if (activeDates.length === 0) {
            return {
                current: 0,
                longest: 0
            };
        }

        let longest = 0;
        let running = 0;
        let previousDate = null;

        activeDates.forEach(dateString => {
            const currentDate = parseLocalDate(dateString);

            if (
                previousDate &&
                daysBetween(previousDate, currentDate) === 1
            ) {
                running++;
            } else {
                running = 1;
            }

            longest = Math.max(longest, running);
            previousDate = currentDate;
        });

        const todayString = formatDate(today);
        const yesterday = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() - 1
        );
        const yesterdayString = formatDate(yesterday);

        const mostRecentDate = activeDates[activeDates.length - 1];

        let current = 0;

        // A streak remains active if the last activity was today
        // or yesterday. Missing today's activity does not break it
        // until the day has actually passed.
        if (
            mostRecentDate === todayString ||
            mostRecentDate === yesterdayString
        ) {
            current = running;
        }

        return {
            current,
            longest
        };
    }

    // Select calendar intensity.
    function getActivityLevel(count) {
        if (count === 0) return 0;
        if (count === 1) return 1;
        if (count === 2) return 2;
        if (count <= 4) return 3;

        return 4;
    }

    // Display the contribution calendar for the current year.
    function renderCalendar(dailyActivity) {
        calendar.innerHTML = "";
        calendarMonths.innerHTML = "";

        const year = today.getFullYear();

        calendarYear.textContent = year;

        const firstDay = new Date(year, 0, 1);
        const lastDay = new Date(year, 11, 31);

        // Monday-based calendar layout.
        const startOffset = (firstDay.getDay() + 6) % 7;

        for (let i = 0; i < startOffset; i++) {
            const emptyCell = document.createElement("span");
            emptyCell.className = "calendar-day calendar-empty";
            emptyCell.style.visibility = "hidden";
            calendar.appendChild(emptyCell);
        }

        let previousMonth = -1;

        const cursor = new Date(firstDay);

        while (cursor <= lastDay) {
            const dateString = formatDate(cursor);
            const count = dailyActivity[dateString] || 0;
            const month = cursor.getMonth();

            if (month !== previousMonth) {
                const monthLabel = document.createElement("span");
                monthLabel.textContent = cursor.toLocaleString(
                    "en",
                    { month: "short" }
                );

                calendarMonths.appendChild(monthLabel);
                previousMonth = month;
            }

            const dayButton = document.createElement("button");

            dayButton.type = "button";
            dayButton.className =
                `calendar-day level-${getActivityLevel(count)}`;

            dayButton.title =
                `${dateString}: ${count} ${count === 1 ? "activity" : "activities"}`;

            dayButton.setAttribute("aria-label", dayButton.title);

            if (cursor > today) {
                dayButton.disabled = true;
                dayButton.style.opacity = "0.3";
            }

            calendar.appendChild(dayButton);

            cursor.setDate(cursor.getDate() + 1);
        }
    }

    // Display saved activities.
    function renderActivityList(activities) {
        activityList.innerHTML = "";

        if (activities.length === 0) {
            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-activity";
            emptyMessage.textContent =
                "Your garden is waiting for its first entry. Start with one small step!";

            activityList.appendChild(emptyMessage);
            return;
        }

        const recentActivities = [...activities]
            .sort((a, b) => {
                return b.date.localeCompare(a.date) ||
                    (b.createdAt || 0) - (a.createdAt || 0);
            })
            .slice(0, 10);

        const icons = {
            "Coding": "💻",
            "Learning": "📚",
            "Project work": "🌱",
            "Problem solving": "🧩",
            "Reading": "📖"
        };

        recentActivities.forEach(activity => {
            const entry = document.createElement("article");
            entry.className = "activity-entry";

            const icon = document.createElement("div");
            icon.className = "activity-entry-icon";
            icon.textContent = icons[activity.type] || "🌿";

            const content = document.createElement("div");
            content.className = "activity-entry-content";

            const heading = document.createElement("h4");
            heading.textContent =
                typeof activity.type === "string"
                    ? activity.type
                    : "Activity";

            const note = document.createElement("p");
            note.textContent =
                typeof activity.note === "string"
                    ? activity.note
                    : "";

            const date = document.createElement("span");
            date.className = "activity-entry-date";

            const parsedDate = parseLocalDate(activity.date);

            date.textContent = parsedDate
                ? parsedDate.toLocaleDateString("en", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                })
                : activity.date;

            content.appendChild(heading);
            content.appendChild(note);
            content.appendChild(date);

            entry.appendChild(icon);
            entry.appendChild(content);

            activityList.appendChild(entry);
        });
    }

    // Update all tracker information.
    function updateDashboard() {
        const activities = getActivities();
        const dailyActivity = getDailyActivity(activities);

        const streaks = calculateStreaks(dailyActivity);

        currentStreakElement.textContent = streaks.current;
        longestStreakElement.textContent = streaks.longest;
        totalSessionsElement.textContent = activities.length;

        renderCalendar(dailyActivity);
        renderActivityList(activities);
    }

    // Set today's date as the default form date.
    dateInput.value = formatDate(today);
    dateInput.max = formatDate(today);

    // Handle a new activity.
    form.addEventListener("submit", event => {
        event.preventDefault();

        const selectedDate = dateInput.value;
        const selectedType = typeInput.value;
        const note = noteInput.value.trim();

        const parsedDate = parseLocalDate(selectedDate);

        if (!parsedDate) {
            message.textContent = "Please choose a valid date.";
            message.classList.add("error");
            return;
        }

        if (parsedDate > today) {
            message.textContent =
                "Future dates cannot be recorded yet.";
            message.classList.add("error");
            return;
        }

        if (!selectedType || !note) {
            message.textContent =
                "Please complete all fields before saving.";
            message.classList.add("error");
            return;
        }

        const activities = getActivities();

        // Allow only one entry per date.
        const existingIndex = activities.findIndex(
            activity => activity.date === selectedDate
        );

        const newActivity = {
            date: selectedDate,
            type: selectedType,
            note: note,
            createdAt: Date.now()
        };

        if (existingIndex !== -1) {
            activities[existingIndex] = newActivity;
        } else {
            activities.push(newActivity);
        }

        if (!saveActivities(activities)) {
            message.textContent =
                "Your activity could not be saved. Please check browser storage settings.";
            message.classList.add("error");
            return;
        }

        message.classList.remove("error");

        message.textContent =
            "Your little progress has been saved. Keep growing! 🌱";

        form.reset();

        dateInput.value = formatDate(today);

        updateDashboard();
    });

    // Initial dashboard display.
    updateDashboard();

});


/* =========================================
   CODEGARDEN - AUTOMATIC GITHUB PROJECTS
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const GITHUB_USERNAME = "Shrinidhi-H-22";

    const projectsContainer = document.getElementById("github-projects");
    const projectCount = document.getElementById("github-project-count");

    if (!projectsContainer || !projectCount) {
        return;
    }

    const API_URL =
        `https://api.github.com/users/${GITHUB_USERNAME}/repos?type=owner&sort=updated&direction=desc&per_page=100`;

    async function loadGitHubProjects() {

        projectsContainer.textContent = "Loading your GitHub projects...";
        projectCount.textContent = "Fetching repositories...";

        try {

            const response = await fetch(API_URL, {
                headers: {
                    "Accept": "application/vnd.github+json"
                }
            });

            if (!response.ok) {
                throw new Error(`GitHub returned status ${response.status}`);
            }

            const repositories = await response.json();

            if (!Array.isArray(repositories)) {
                throw new Error("Unexpected GitHub response.");
            }

            projectsContainer.innerHTML = "";

            if (repositories.length === 0) {
                projectsContainer.textContent =
                    "No public repositories found yet. Your next project can grow here!";

                projectCount.textContent = "0 public projects";
                return;
            }

            projectCount.textContent =
                `${repositories.length} public ${repositories.length === 1 ? "project" : "projects"}`;

            repositories.forEach(repo => {

                const card = document.createElement("article");
                card.className = "github-project-card";

                const top = document.createElement("div");
                top.className = "github-project-top";

                const icon = document.createElement("span");
                icon.className = "github-project-icon";
                icon.textContent = "🌿";

                const visibility = document.createElement("span");
                visibility.className = "github-project-visibility";
                visibility.textContent = "PUBLIC";

                top.appendChild(icon);
                top.appendChild(visibility);

                const title = document.createElement("h3");
                title.textContent = repo.name;

                const description = document.createElement("p");
                description.className = "github-project-description";
                description.textContent =
                    repo.description || "A project growing in my coding journey.";

                const details = document.createElement("div");
                details.className = "github-project-details";

                const language = document.createElement("span");
                language.textContent = repo.language || "Language not specified";

                const stars = document.createElement("span");
                stars.textContent = `★ ${repo.stargazers_count}`;

                details.appendChild(language);
                details.appendChild(stars);

                const updated = document.createElement("p");
                updated.className = "github-project-updated";

                const updatedDate = new Date(repo.updated_at);

                updated.textContent =
                    `Last updated: ${updatedDate.toLocaleDateString("en", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    })}`;

                const link = document.createElement("a");
                link.className = "github-project-link";
                link.href = repo.html_url;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "Explore repository ↗";

                card.appendChild(top);
                card.appendChild(title);
                card.appendChild(description);
                card.appendChild(details);
                card.appendChild(updated);
                card.appendChild(link);

                projectsContainer.appendChild(card);

            });

        } catch (error) {

            console.error("GitHub project loading error:", error);

            projectsContainer.textContent =
                "Projects couldn't be loaded right now. Please refresh the page to try again.";

            projectCount.textContent = "Projects temporarily unavailable";

        }

    }

    loadGitHubProjects();

});
