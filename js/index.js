
// Watch Demo Button
const watchDemo = document.getElementById("watchDemo");

if (watchDemo) {
    watchDemo.addEventListener("click", function () {

        const demoModal = new bootstrap.Modal(
            document.getElementById("demoModal")
        );

        demoModal.show();

    });
}


// Mobile Navbar Auto Close
const navLinks = document.querySelectorAll(".navbar-nav .nav-link");

const navbarMenu = document.getElementById("navbarMenu");

navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        if (window.innerWidth < 992) {

            const bsCollapse = bootstrap.Collapse.getOrCreateInstance(
                navbarMenu,
                { toggle: false }
            );

            bsCollapse.hide();

        }

    });

});


// Active Navigation
navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});
