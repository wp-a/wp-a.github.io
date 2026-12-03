(function () {
    const cssCacheVersion = '20261204-ui-upgrade';
    const articleCssCacheVersion = '20261204-ui-upgrade';

    const pageStyles = [
        {
            name: 'categories',
            href: '/css/categories.css?v=' + cssCacheVersion,
            matches(pathname) {
                return pathname === '/categories/' || pathname.startsWith('/categories/');
            },
            removeWhenUnused: true
        },
        {
            name: 'article',
            href: '/css/medium-style.css?v=' + articleCssCacheVersion,
            matches(pathname) {
                return /^\/\d{4}\/\d{2}\/[^/]+/.test(pathname);
            },
            removeWhenUnused: false
        }
    ];

    const pageScripts = [
        {
            name: 'home-hero',
            src: '/js/home-hero-motion.js',
            matches(pathname) {
                return pathname === '/' || pathname === '/index.html';
            }
        },
        {
            name: 'tag-explorer',
            src: '/js/tag-explorer.js?v=' + cssCacheVersion,
            matches(pathname) {
                return pathname === '/tags/' || pathname === '/tags/index.html' || pathname === '/tags';
            }
        },
        {
            name: 'post-reading',
            src: '/js/post-reading-enhancements.js?v=20261204-ui-upgrade',
            matches(pathname) {
                return /^\/\d{4}\/\d{2}\/[^/]+/.test(pathname);
            }
        }
    ];

    function syncPageStyles() {
        const pathname = window.location.pathname;

        pageStyles.forEach(({ name, href, matches, removeWhenUnused }) => {
            const selector = `link[data-page-style="${name}"]`;
            const existing = document.head.querySelector(selector);

            if (!matches(pathname)) {
                if (existing && removeWhenUnused) existing.remove();
                return;
            }

            if (existing) return;

            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.dataset.pageStyle = name;
            document.head.appendChild(link);
        });
    }

    function syncPageScripts() {
        const pathname = window.location.pathname;

        pageScripts.forEach(({ name, src, matches }) => {
            if (!matches(pathname)) return;
            if (document.querySelector(`script[data-page-script="${name}"]`)) return;

            const script = document.createElement('script');
            script.src = src;
            script.async = false;
            script.dataset.pageScript = name;
            document.body.appendChild(script);
        });
    }

    function syncPageAssets() {
        syncPageStyles();
        syncPageScripts();
    }

    syncPageAssets();
    document.addEventListener('pjax:complete', syncPageAssets);
})();
