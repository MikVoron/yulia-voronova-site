		(function primeGuestTourVisibility() {
			const showGuestTour = new URLSearchParams(location.search).get('guestTour') === '1';
			if (showGuestTour) document.documentElement.classList.add('sp-guest-tour-preview');
			try {
				// Match Auth.isLoggedIn() before the homepage script can initialize the member UI.
				if (localStorage.getItem('hp_user')) document.documentElement.classList.add('sp-home-session-pending');
			} catch { /* The server HTML already shows the guest state. */ }
		})();
