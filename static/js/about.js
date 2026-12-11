
document.addEventListener("DOMContentLoaded", function () {

    // ================= CURRENT YEAR =================

    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }


    // ================= SCROLL REVEAL =================

    const sections = document.querySelectorAll(
        ".who-section, .purpose-card, .service-card, .value-card, .contact-info, .contact-form"
    );

    if ("IntersectionObserver" in window) {

        sections.forEach(function (element) {
            element.classList.add("reveal");
        });

        const observer = new IntersectionObserver(
            function (entries, observer) {

                entries.forEach(function (entry) {

                    if (entry.isIntersecting) {
                        entry.target.classList.add("show");
                        observer.unobserve(entry.target);
                    }

                });

            },
            {
                threshold: 0.15
            }
        );

        sections.forEach(function (element) {
            observer.observe(element);
        });

    }


    // ================= MOBILE NAVBAR =================

    const navLinks = document.querySelectorAll(
        ".navbar-nav .nav-link"
    );

    const navbarMenu = document.getElementById("navbarMenu");

    navLinks.forEach(function (link) {

        link.addEventListener("click", function () {

            if (
                navbarMenu &&
                navbarMenu.classList.contains("show")
            ) {

                bootstrap.Collapse
                    .getOrCreateInstance(navbarMenu)
                    .hide();

            }

        });

    });


    // ================= CONTACT FORM =================

    const contactForm = document.getElementById("contactForm");

    if (contactForm) {

        contactForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const name = document.getElementById("contactName").value.trim();
            const email = document.getElementById("contactEmail").value.trim();
            const subject = document.getElementById("contactSubject").value.trim();
            const message = document.getElementById("contactMessage").value.trim();

            const feedback = document.getElementById("contactFeedback");

            if (!name || !email || !subject || !message) {
                feedback.textContent = "Please complete all fields.";
                return;
            }

            const receiverEmail = "your-email@example.com";

            const mailSubject = encodeURIComponent(subject);

            const mailBody = encodeURIComponent(
                "Name: " + name +
                "\nEmail: " + email +
                "\n\nMessage:\n" + message
            );

            feedback.textContent =
                "Opening your email application...";

            window.location.href =
                "mailto:" + receiverEmail +
                "?subject=" + mailSubject +
                "&body=" + mailBody;

        });

    }

});
