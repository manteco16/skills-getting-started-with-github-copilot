document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, className) {
    messageDiv.textContent = message;
    messageDiv.className = className;
    messageDiv.classList.remove("hidden");
    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function renderParticipants(activityCard, activityName, details) {
    const participantsList = activityCard.querySelector(".participants-list");
    const participantsHeading = activityCard.querySelector(".participants-section h5");
    participantsHeading.textContent = `Participants (${details.participants.length})`;
    participantsList.replaceChildren();

    if (details.participants.length === 0) {
      const listItem = document.createElement("li");
      listItem.className = "no-participants";
      listItem.textContent = "No participants yet";
      participantsList.appendChild(listItem);
      return;
    }

    details.participants.forEach((participant) => {
      const listItem = document.createElement("li");
      listItem.className = "participant-item";

      const email = document.createElement("span");
      email.textContent = participant;
      listItem.appendChild(email);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "remove-participant";
      removeButton.setAttribute("aria-label", `Remove ${participant} from ${activityName}`);
      removeButton.title = "Remove participant";

      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("focusable", "false");
      const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      iconPath.setAttribute("d", "M3 6h18m-2 0-1 14H6L5 6m3 0V4h8v2m-7 4v6m4-6v6");
      iconPath.setAttribute("fill", "none");
      iconPath.setAttribute("stroke", "currentColor");
      iconPath.setAttribute("stroke-width", "2");
      iconPath.setAttribute("stroke-linecap", "round");
      iconPath.setAttribute("stroke-linejoin", "round");
      icon.appendChild(iconPath);
      removeButton.appendChild(icon);

      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/participants?email=${encodeURIComponent(participant)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (!response.ok) {
            showMessage(result.detail || "Unable to remove participant", "error");
            removeButton.disabled = false;
            return;
          }

          details.participants = details.participants.filter((email) => email !== participant);
          const spotsLeft = details.max_participants - details.participants.length;
          activityCard.querySelector(".availability span").textContent = `${spotsLeft} spots left`;
          renderParticipants(activityCard, activityName, details);
        } catch (error) {
          console.error("Error removing participant:", error);
          showMessage("Failed to remove participant. Please try again.", "error");
          removeButton.disabled = false;
        }
      });

      listItem.appendChild(removeButton);
      participantsList.appendChild(listItem);
    });
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.querySelectorAll("option:not([value=''])").forEach((option) => {
        option.remove();
      });

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="availability"><strong>Availability:</strong> <span>${spotsLeft} spots left</span></p>
          <div class="participants-section">
            <h5></h5>
            <ul class="participants-list"></ul>
          </div>
        `;

        renderParticipants(activityCard, name, details);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
      return true;
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
      return false;
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        signupForm.reset();
        const refreshed = await fetchActivities();
        if (refreshed) {
          showMessage(result.message, "success");
        } else {
          showMessage(
            `${result.message}. The activity list could not be refreshed; please reload the page.`,
            "error"
          );
        }
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
