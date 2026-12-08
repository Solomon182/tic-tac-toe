document.addEventListener("DOMContentLoaded", () => {
    const banner = document.getElementById("environment-banner");
    const env = window.APP_ENV || "unknown";

    const names = {
        development: "DEVELOPMENT ENVIRONMENT",
        staging: "STAGING ENVIRONMENT",
        production: "PRODUCTION ENVIRONMENT"
    };

    banner.textContent = names[env] || "UNKNOWN ENVIRONMENT";
    banner.className = `environment-banner env-${env}`;
});