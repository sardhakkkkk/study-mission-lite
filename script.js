const STORAGE_KEY = "study-mission-lite-tasks";
const STREAK_STORAGE_KEY = "study-mission-lite-streak";
const THEME_STORAGE_KEY = "study-mission-lite-theme";
const STREAK_HISTORY_DAYS = 366;

const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");
const themeStorageMessage = document.querySelector("#theme-storage-message");
const taskForm = document.querySelector("#task-form");
const taskNameInput = document.querySelector("#task-name");
const dueDateInput = document.querySelector("#task-due-date");
const taskList = document.querySelector("#task-list");
const completionCount = document.querySelector("#completion-count");
const emptyState = document.querySelector("#empty-state");
const storageMessage = document.querySelector("#storage-message");
const streakCount = document.querySelector("#streak-count");
const streakUnit = document.querySelector("#streak-unit");
const streakBest = document.querySelector("#streak-best");
const streakBestUnit = document.querySelector("#streak-best-unit");
const streakMessage = document.querySelector("#streak-message");
const streakStorageMessage = document.querySelector("#streak-storage-message");
const streakCalendarMonth = document.querySelector("#streak-calendar-month");
const streakCalendarDays = document.querySelector("#streak-calendar-days");

let currentTheme = loadTheme();
applyTheme(currentTheme);
let tasks = loadTasks();

function loadTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === null || savedTheme === "light" || savedTheme === "dark") {
      return savedTheme ?? "light";
    }

    themeStorageMessage.textContent = "Your saved theme preference wasn't recognized. Using light mode.";
    return "light";
  } catch (error) {
    themeStorageMessage.textContent = "Your theme preference couldn't be loaded from this device.";
    return "light";
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    themeStorageMessage.textContent = "";
  } catch (error) {
    themeStorageMessage.textContent = "Your theme couldn't be saved; it will reset when you reopen the app.";
  }
}

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) return [];

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) {
      throw new Error("Saved tasks are not in the expected format.");
    }

    return parsedTasks.filter((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.name === "string" &&
      typeof task.dueDate === "string" &&
      typeof task.done === "boolean"
    );
  } catch (error) {
    storageMessage.textContent = "Saved tasks couldn't be loaded from this device.";
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storageMessage.textContent = "";
    return true;
  } catch (error) {
    storageMessage.textContent = "Tasks couldn't be saved on this device.";
    return false;
  }
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDateString(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function shiftDateString(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  return localDateString(new Date(year, month - 1, day + days));
}

function currentStreakDates(streak) {
  if (!streak.lastActiveDate || streak.current === 0) return [];

  const dateCount = Math.min(streak.current, STREAK_HISTORY_DAYS);
  return Array.from({ length: dateCount }, (_, index) =>
    shiftDateString(streak.lastActiveDate, index - dateCount + 1)
  );
}

function loadStreak() {
  try {
    const savedStreak = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!savedStreak) {
      return { lastActiveDate: "", current: 0, best: 0, activeDates: [] };
    }

    const parsedStreak = JSON.parse(savedStreak);
    if (
      !parsedStreak ||
      typeof parsedStreak.lastActiveDate !== "string" ||
      (parsedStreak.lastActiveDate && !isValidDateString(parsedStreak.lastActiveDate)) ||
      !Number.isInteger(parsedStreak.current) ||
      parsedStreak.current < 0 ||
      !Number.isInteger(parsedStreak.best) ||
      parsedStreak.best < 0 ||
      (parsedStreak.activeDates !== undefined &&
        (!Array.isArray(parsedStreak.activeDates) ||
          parsedStreak.activeDates.some((date) => typeof date !== "string" || !isValidDateString(date))))
    ) {
      throw new Error("Saved streak is not in the expected format.");
    }

    return {
      ...parsedStreak,
      activeDates: Array.isArray(parsedStreak.activeDates)
        ? Array.from(new Set(parsedStreak.activeDates))
        : currentStreakDates(parsedStreak),
    };
  } catch (error) {
    streakStorageMessage.textContent = "Your study streak couldn't be loaded from this device.";
    return { lastActiveDate: "", current: 0, best: 0, activeDates: [] };
  }
}

function saveStreak(streak) {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streak));
    streakStorageMessage.textContent = "";
    return true;
  } catch (error) {
    streakStorageMessage.textContent = "Your study streak couldn't be saved on this device.";
    return false;
  }
}

function streakMessageFor(days) {
  if (days >= 30) return "Incredible! You're a study streak legend! 🏆";
  if (days >= 14) return "Two weeks strong! You're unstoppable! 🚀";
  if (days >= 7) return "A whole week! Your study superpower is growing! ✨";
  if (days >= 2) return "Amazing momentum—come back tomorrow to keep it alive!";
  return "Your streak starts today—come back tomorrow to keep it glowing!";
}

function recordDailyVisit() {
  const streak = loadStreak();
  const now = new Date();
  const today = localDateString(now);
  const yesterday = localDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));

  if (streak.lastActiveDate !== today) {
    streak.current = streak.lastActiveDate === yesterday ? streak.current + 1 : 1;
    streak.best = Math.max(streak.best, streak.current);
    streak.lastActiveDate = today;
  }

  if (!streak.activeDates.includes(today)) {
    streak.activeDates.push(today);
  }
  const firstRetainedDate = shiftDateString(today, -STREAK_HISTORY_DAYS + 1);
  streak.activeDates = streak.activeDates
    .filter((date) => date >= firstRetainedDate)
    .sort();

  saveStreak(streak);
  streakCount.textContent = String(streak.current);
  streakUnit.textContent = streak.current === 1 ? "day" : "days";
  streakBest.textContent = String(streak.best);
  streakBestUnit.textContent = streak.best === 1 ? "day" : "days";
  streakMessage.textContent = streakMessageFor(streak.current);
  return streak;
}

function renderStreakCalendar(activeDates, dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const firstOfMonth = new Date(year, month - 1, 1);
  const monthLabel = firstOfMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const activeDateSet = new Set(activeDates);
  const today = localDateString(new Date(year, month - 1, day));
  const daysInMonth = new Date(year, month, 0).getDate();

  streakCalendarMonth.textContent = monthLabel;
  streakCalendarDays.setAttribute("aria-label", `Study activity for ${monthLabel}`);
  streakCalendarDays.replaceChildren();

  for (let blank = 0; blank < firstOfMonth.getDay(); blank += 1) {
    const emptyDay = document.createElement("li");
    emptyDay.className = "calendar-day is-empty";
    emptyDay.setAttribute("aria-hidden", "true");
    streakCalendarDays.append(emptyDay);
  }

  for (let dayOfMonth = 1; dayOfMonth <= daysInMonth; dayOfMonth += 1) {
    const date = localDateString(new Date(year, month - 1, dayOfMonth));
    const dateCell = document.createElement("li");
    dateCell.className = "calendar-day";
    if (activeDateSet.has(date)) dateCell.classList.add("is-active");
    if (date === today) dateCell.classList.add("is-today");

    const dateLabel = new Date(year, month - 1, dayOfMonth).toLocaleDateString(undefined, {
      month: "long",
      day: "numeric",
    });
    const dateElement = document.createElement("time");
    dateElement.dateTime = date;
    dateElement.setAttribute(
      "aria-label",
      activeDateSet.has(date) ? `${dateLabel}, used the app` : dateLabel
    );
    dateElement.textContent = String(dayOfMonth);
    dateCell.append(dateElement);
    streakCalendarDays.append(dateCell);
  }
}

function formatDueDate(dateString) {
  if (!dateString) return "No due date";

  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function renderTasks() {
  const sortedTasks = [...tasks].sort((first, second) => {
    if (!first.dueDate && !second.dueDate) return 0;
    if (!first.dueDate) return 1;
    if (!second.dueDate) return -1;
    return first.dueDate.localeCompare(second.dueDate);
  });
  const doneCount = tasks.filter((task) => task.done).length;

  completionCount.textContent = `${doneCount} of ${tasks.length} done`;
  emptyState.hidden = tasks.length > 0;
  taskList.replaceChildren();

  for (const task of sortedTasks) {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.done) item.classList.add("is-done");
    if (task.dueDate && task.dueDate < localDateString()) {
      item.classList.add("is-overdue");
    }

    const checkbox = document.createElement("input");
    checkbox.className = "task-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.dataset.taskId = task.id;
    checkbox.setAttribute("aria-label", `Mark "${task.name}" as done`);

    const details = document.createElement("div");
    details.className = "task-details";

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.name;

    const dueDate = document.createElement("span");
    dueDate.className = "task-due-date";
    dueDate.textContent = formatDueDate(task.dueDate);

    details.append(name, dueDate);
    item.append(checkbox, details);
    taskList.append(item);
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = taskNameInput.value.trim();
  if (!name) {
    taskNameInput.focus();
    return;
  }

  tasks.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name,
    dueDate: dueDateInput.value,
    done: false,
  });

  saveTasks();
  renderTasks();
  taskForm.reset();
  taskNameInput.focus();
});

taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-task-id]");
  if (!checkbox) return;

  const task = tasks.find((item) => item.id === checkbox.dataset.taskId);
  if (!task) return;

  task.done = checkbox.checked;
  saveTasks();
  renderTasks();
});

themeToggle.addEventListener("click", () => {
  currentTheme = currentTheme === "light" ? "dark" : "light";
  applyTheme(currentTheme);
  saveTheme(currentTheme);
});

const streak = recordDailyVisit();
renderStreakCalendar(streak.activeDates, streak.lastActiveDate);
renderTasks();
