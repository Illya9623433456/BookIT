const LANG_KEY = 'bookit_lang';
const SUPPORTED = ['en', 'pl'];

const messages = {
  en: {
    page: {
      events: 'BookIt – Your next great plan starts here',
      event: 'Event – BookIt',
      login: 'Log in – BookIt',
      bookings: 'My bookings – BookIt',
      admin: 'Organizer studio – BookIt',
    },
    nav: {
      explore: 'Explore events',
      bookings: 'My bookings',
      manage: 'Manage events',
      myAccount: 'My account',
      admin: 'Admin',
      login: 'Log in',
      logout: 'Log out',
      main: 'Main',
    },
    theme: { toDark: 'Switch to dark mode', toLight: 'Switch to light mode' },
    lang: { switch: 'Zmień język na polski' },
    footer: {
      tagline: 'Good plans, made simple.',
      help: 'Help center',
      privacy: 'Privacy',
      terms: 'Terms',
      api: 'API docs',
    },
    common: {
      browseEvents: 'Browse events',
      confirm: 'Confirm',
      goBack: 'Go back',
      offline: 'Cannot reach the server. Is it running?',
      somethingWrong: 'Something went wrong',
    },
    categories: {
      music: { label: 'Music', tagline: "A little live music. A night you'll remember." },
      tech: { label: 'Tech', tagline: 'Fresh ideas and the people building them.' },
      workshop: { label: 'Workshops', tagline: 'Learn something new with your own hands.' },
      sport: { label: 'Sport', tagline: 'Move together. Feel better.' },
      other: { label: 'Other', tagline: 'Good people, good plans.' },
    },
    card: {
      seatsLeft: { one: '{count} of {total} seats left', other: '{count} of {total} seats left' },
      noSeats: 'No seats available',
      seatsAria: 'Seats left',
      book: 'Book',
      soldOut: 'Sold out',
    },
    events: {
      eyebrow: 'Go out. Find your people.',
      title: 'Your next great plan starts here.',
      lead: 'Live music, fresh ideas, and a seat with your name on it.',
      searchLabel: 'Search events',
      searchPlaceholder: 'Search events, places, or interests',
      filterAria: 'Filter by category',
      all: 'All',
      discover: 'Discover this week',
      finding: 'Finding your next plan',
      loading: 'Loading…',
      count: { one: '{count} event', other: '{count} events' },
      emptyTitle: 'No events found',
      emptyText: 'Try a different search or category.',
      errorTitle: 'Could not load events',
      pagination: 'Pagination',
      prevPage: 'Previous page',
      nextPage: 'Next page',
    },
    event: {
      back: 'All events',
      notFoundTitle: 'Event not found',
      notFoundText: 'This event does not exist or was removed.',
      noDescription: 'No description yet.',
      about: 'About this event',
      goodToKnow: 'Good to know',
      goodToKnowItems: ['All ages welcome', 'Free entry – no payment needed', 'Cancel anytime before the event starts'],
    },
    booking: {
      title: 'Save your spot',
      started: 'This event has started',
      soldOut: 'Sold out',
      onlyLeft: { one: 'Only {count} seat left', other: 'Only {count} seats left' },
      seats: 'Seats',
      fewer: 'Fewer seats',
      more: 'More seats',
      available: '{available} of {total} seats available',
      total: 'Total',
      free: 'Free',
      closed: 'Booking closed',
      loginToBook: 'Log in to book',
      reserve: 'Reserve seats',
      hold: 'Your reservation is held for 10 minutes.',
      holdSub: 'Confirm your booking before the timer ends.',
      reserved: { one: '{count} seat reserved! Confirm within 10 minutes.', other: '{count} seats reserved! Confirm within 10 minutes.' },
    },
    organizer: {
      title: 'Organizer tools',
      booked: '{booked} of {total} seats booked',
      edit: 'Edit event',
      guests: 'Guest list',
      note: 'Organizer accounts manage events. Guests book seats from their own accounts.',
    },
    auth: {
      login: {
        title: 'Good to see you again.',
        subtitle: 'Log in to reserve seats and manage your plans.',
        button: 'Log in',
        placeholder: 'Enter your password',
      },
      register: {
        title: 'Make room for good plans.',
        subtitle: 'Join BookIt and find your next experience.',
        button: 'Create account',
        placeholder: 'At least 8 characters',
      },
      tabLogin: 'Log in',
      tabRegister: 'Register',
      name: 'Full name',
      email: 'Email address',
      password: 'Password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      forgot: 'Forgot password?',
      forgotToast: 'Password reset is coming soon. For now, ask the organizer for help.',
      hint: 'New around here? Choose Register to get started.',
      terms: 'By creating an account, you agree to our <a href="#">Terms of service</a> and <a href="#">Privacy policy</a>.',
      footnote: 'Your next great experience is one booking away.',
    },
    bookings: {
      eyebrow: 'Your plans, all in one place',
      heading: 'My bookings',
      lead: "Keep track of the moments you're looking forward to.",
      filterAria: 'Filter bookings',
      all: 'All bookings',
      upcoming: 'Upcoming',
      localTime: 'Bookings are shown in your local time.',
      status: { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled', expired: 'Expired' },
      leftToConfirm: '{time} left to confirm',
      confirm: 'Confirm booking',
      cancelReservation: 'Cancel reservation',
      onList: "You're on the list",
      cancelBooking: 'Cancel booking',
      cancelledOn: 'Cancelled on {date}',
      expiredOn: 'Expired on {date}',
      similar: 'Browse similar events',
      seatsRef: { one: '{count} seat · Booking {ref}', other: '{count} seats · Booking {ref}' },
      emptyTitle: 'No bookings yet',
      emptyText: 'Your next great plan is waiting. Find an event you love and save your seat.',
      noUpcomingTitle: 'No upcoming plans',
      noUpcomingText: 'Your pending and confirmed bookings for future events will show up here.',
      loadError: 'Could not load bookings',
      confirmedToast: "Booking confirmed. You're on the list!",
      cancelledToast: 'Booking cancelled.',
      cancelPending: {
        title: 'Cancel this reservation?',
        message: 'Your held seats for "{title}" will be released for other guests.',
        confirm: 'Cancel reservation',
        cancel: 'Keep it',
      },
      cancelConfirmed: {
        title: 'Cancel your booking?',
        message: 'You will lose your spot at "{title}". This can\'t be undone.',
        confirm: 'Cancel booking',
        cancel: 'Keep my booking',
      },
    },
    admin: {
      backEvents: 'Back to events',
      backManage: 'Back to manage events',
      eyebrow: 'Organizer studio',
      create: {
        title: 'Create an event',
        subtitle: "Bring people together. We'll take care of the seats.",
        note: 'All fields are required unless marked optional.',
        button: 'Save event',
      },
      edit: {
        title: 'Edit your event',
        subtitle: 'Keep the details fresh for your next full house.',
        note: { one: 'Published · {count} seat booked · Changes are visible immediately.', other: 'Published · {count} seats booked · Changes are visible immediately.' },
        button: 'Save changes',
      },
      details: 'Event details',
      titleLabel: 'Event title',
      titlePlaceholder: 'e.g. Indie nights: live at The Loft',
      description: 'Description',
      optional: '(optional)',
      descriptionPlaceholder: 'What makes this event worth showing up for?',
      category: 'Category',
      location: 'Location',
      locationPlaceholder: 'e.g. Warsaw, Hydrozagadka',
      date: 'Date',
      time: 'Start time',
      seats: 'Total seats',
      seatsHint: 'Choose a capacity between 1 and 10,000 seats.',
      saveDraft: 'Save draft',
      cancelEdit: 'Cancel editing',
      afterPublish: 'You can edit event details after publishing.',
      preview: 'Live preview',
      previewTitle: 'Your event title',
      previewLocation: 'Location',
      tipTitle: 'Ready for your first guest?',
      tipText: 'Once published, your event appears in Explore. Guests can reserve seats and confirm within 10 minutes.',
      yourEvents: 'Your events',
      colEvent: 'Event',
      colDate: 'Date & time',
      colSeats: 'Seats booked / total',
      colActions: 'Actions',
      tableNote: 'Seat counts update as guests book and confirm. Edit details or delete an event using the row actions.',
      noEvents: 'No events yet – create the first one above.',
      editAction: 'Edit',
      deleteAction: 'Delete',
      editAria: 'Edit {title}',
      deleteAria: 'Delete {title}',
        guests: {
        action: 'Guests',
        aria: 'Guest list for {title}',
        title: 'Guest list',
        close: 'Close',
        loading: 'Loading guests…',
        confirmed: 'Confirmed seats',
        pending: 'Pending seats',
        free: 'Free seats',
        people: 'Guests',
        emptyTitle: 'No bookings yet',
        emptyText: 'Guests who reserve seats will show up here.',
        seats: { one: '{count} seat', other: '{count} seats' },
        bookedAt: 'booked {date}',
      },
      draftSaved: 'Draft saved on this device.',
      draftRestored: 'Your saved draft was restored.',
      saved: 'Changes saved.',
      published: 'Event published! It is now visible in Explore.',
      deleted: 'Event deleted.',
      deleteDialog: {
        title: 'Delete this event?',
        message: '"{title}" and all of its bookings will be removed. Guests will lose their seats. This can\'t be undone.',
        confirm: 'Delete event',
        cancel: 'Keep event',
      },
    },
    picker: {
      pickDate: 'Pick a date',
      pickTime: 'Pick a time',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      clear: 'Clear',
      today: 'Today',
      weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    },
    fieldErrors: {
      startsAt: 'Pick a date and time in the future.',
    },
  },

  pl: {
    page: {
      events: 'BookIt – Twój następny świetny plan zaczyna się tutaj',
      event: 'Wydarzenie – BookIt',
      login: 'Logowanie – BookIt',
      bookings: 'Moje rezerwacje – BookIt',
      admin: 'Studio organizatora – BookIt',
    },
    nav: {
      explore: 'Odkrywaj wydarzenia',
      bookings: 'Moje rezerwacje',
      manage: 'Zarządzaj wydarzeniami',
      myAccount: 'Moje konto',
      admin: 'Admin',
      login: 'Zaloguj się',
      logout: 'Wyloguj się',
      main: 'Główna nawigacja',
    },
    theme: { toDark: 'Włącz tryb ciemny', toLight: 'Włącz tryb jasny' },
    lang: { switch: 'Switch language to English' },
    footer: {
      tagline: 'Dobre plany, bez komplikacji.',
      help: 'Centrum pomocy',
      privacy: 'Prywatność',
      terms: 'Regulamin',
      api: 'Dokumentacja API',
    },
    common: {
      browseEvents: 'Przeglądaj wydarzenia',
      confirm: 'Potwierdź',
      goBack: 'Wróć',
      offline: 'Brak połączenia z serwerem. Czy jest uruchomiony?',
      somethingWrong: 'Coś poszło nie tak',
    },
    categories: {
      music: { label: 'Muzyka', tagline: 'Trochę muzyki na żywo. Wieczór, który zapamiętasz.' },
      tech: { label: 'Technologia', tagline: 'Świeże pomysły i ludzie, którzy je tworzą.' },
      workshop: { label: 'Warsztaty', tagline: 'Naucz się czegoś nowego własnymi rękami.' },
      sport: { label: 'Sport', tagline: 'Ruszaj się razem z innymi. Poczuj się lepiej.' },
      other: { label: 'Inne', tagline: 'Dobrzy ludzie, dobre plany.' },
    },
    card: {
      seatsLeft: {
        one: 'Zostało {count} z {total} miejsc',
        few: 'Zostały {count} z {total} miejsc',
        many: 'Zostało {count} z {total} miejsc',
        other: 'Zostało {count} z {total} miejsc',
      },
      noSeats: 'Brak wolnych miejsc',
      seatsAria: 'Wolne miejsca',
      book: 'Rezerwuj',
      soldOut: 'Wyprzedane',
    },
    events: {
      eyebrow: 'Wyjdź z domu. Znajdź swoich ludzi.',
      title: 'Twój następny świetny plan zaczyna się tutaj.',
      lead: 'Muzyka na żywo, świeże pomysły i miejsce z Twoim imieniem.',
      searchLabel: 'Szukaj wydarzeń',
      searchPlaceholder: 'Szukaj wydarzeń, miejsc lub zainteresowań',
      filterAria: 'Filtruj według kategorii',
      all: 'Wszystkie',
      discover: 'Odkryj w tym tygodniu',
      finding: 'Szukamy Twojego następnego planu',
      loading: 'Ładowanie…',
      count: { one: '{count} wydarzenie', few: '{count} wydarzenia', many: '{count} wydarzeń', other: '{count} wydarzenia' },
      emptyTitle: 'Nie znaleziono wydarzeń',
      emptyText: 'Spróbuj innej frazy lub kategorii.',
      errorTitle: 'Nie udało się wczytać wydarzeń',
      pagination: 'Stronicowanie',
      prevPage: 'Poprzednia strona',
      nextPage: 'Następna strona',
    },
    event: {
      back: 'Wszystkie wydarzenia',
      notFoundTitle: 'Nie znaleziono wydarzenia',
      notFoundText: 'To wydarzenie nie istnieje albo zostało usunięte.',
      noDescription: 'Brak opisu.',
      about: 'O wydarzeniu',
      goodToKnow: 'Warto wiedzieć',
      goodToKnowItems: ['Dla osób w każdym wieku', 'Wstęp wolny – bez płatności', 'Możesz anulować w każdej chwili przed rozpoczęciem'],
    },
    booking: {
      title: 'Zarezerwuj miejsce',
      started: 'Wydarzenie już się rozpoczęło',
      soldOut: 'Wyprzedane',
      onlyLeft: {
        one: 'Zostało tylko {count} miejsce',
        few: 'Zostały tylko {count} miejsca',
        many: 'Zostało tylko {count} miejsc',
        other: 'Zostało tylko {count} miejsc',
      },
      seats: 'Liczba miejsc',
      fewer: 'Mniej miejsc',
      more: 'Więcej miejsc',
      available: 'Dostępne miejsca: {available} z {total}',
      total: 'Razem',
      free: 'Bezpłatnie',
      closed: 'Rezerwacja zamknięta',
      loginToBook: 'Zaloguj się, aby zarezerwować',
      reserve: 'Zarezerwuj miejsca',
      hold: 'Rezerwacja czeka na Ciebie 10 minut.',
      holdSub: 'Potwierdź ją, zanim skończy się czas.',
      reserved: {
        one: 'Zarezerwowano {count} miejsce! Potwierdź w ciągu 10 minut.',
        few: 'Zarezerwowano {count} miejsca! Potwierdź w ciągu 10 minut.',
        many: 'Zarezerwowano {count} miejsc! Potwierdź w ciągu 10 minut.',
        other: 'Zarezerwowano {count} miejsc! Potwierdź w ciągu 10 minut.',
      },
    },
    organizer: {
      title: 'Narzędzia organizatora',
      booked: 'Zajęte miejsca: {booked} z {total}',
      edit: 'Edytuj wydarzenie',
      guests: 'Lista gości',
      note: 'Konto organizatora służy do zarządzania wydarzeniami. Goście rezerwują miejsca na własnych kontach.',
    },
    auth: {
      login: {
        title: 'Miło Cię znowu widzieć.',
        subtitle: 'Zaloguj się, aby rezerwować miejsca i zarządzać planami.',
        button: 'Zaloguj się',
        placeholder: 'Wpisz hasło',
      },
      register: {
        title: 'Zrób miejsce na dobre plany.',
        subtitle: 'Dołącz do BookIt i znajdź swoje następne przeżycie.',
        button: 'Utwórz konto',
        placeholder: 'Co najmniej 8 znaków',
      },
      tabLogin: 'Logowanie',
      tabRegister: 'Rejestracja',
      name: 'Imię i nazwisko',
      email: 'Adres e-mail',
      password: 'Hasło',
      showPassword: 'Pokaż hasło',
      hidePassword: 'Ukryj hasło',
      forgot: 'Nie pamiętasz hasła?',
      forgotToast: 'Reset hasła pojawi się wkrótce. Na razie poproś organizatora o pomoc.',
      hint: 'Jesteś tu nowy? Wybierz Rejestrację, aby zacząć.',
      terms: 'Tworząc konto, akceptujesz <a href="#">Regulamin</a> i <a href="#">Politykę prywatności</a>.',
      footnote: 'Twoje następne świetne przeżycie jest o jedną rezerwację stąd.',
    },
    bookings: {
      eyebrow: 'Twoje plany w jednym miejscu',
      heading: 'Moje rezerwacje',
      lead: 'Miej pod ręką wszystko, na co czekasz.',
      filterAria: 'Filtruj rezerwacje',
      all: 'Wszystkie',
      upcoming: 'Nadchodzące',
      localTime: 'Godziny są pokazane w Twojej strefie czasowej.',
      status: { pending: 'Oczekuje', confirmed: 'Potwierdzona', cancelled: 'Anulowana', expired: 'Wygasła' },
      leftToConfirm: 'Zostało {time} na potwierdzenie',
      confirm: 'Potwierdź rezerwację',
      cancelReservation: 'Anuluj rezerwację',
      onList: 'Jesteś na liście',
      cancelBooking: 'Anuluj rezerwację',
      cancelledOn: 'Anulowana {date}',
      expiredOn: 'Wygasła {date}',
      similar: 'Zobacz podobne wydarzenia',
      seatsRef: {
        one: '{count} miejsce · Rezerwacja {ref}',
        few: '{count} miejsca · Rezerwacja {ref}',
        many: '{count} miejsc · Rezerwacja {ref}',
        other: '{count} miejsc · Rezerwacja {ref}',
      },
      emptyTitle: 'Nie masz jeszcze rezerwacji',
      emptyText: 'Twój następny świetny plan czeka. Znajdź wydarzenie i zarezerwuj miejsce.',
      noUpcomingTitle: 'Brak nadchodzących planów',
      noUpcomingText: 'Tu pojawią się Twoje oczekujące i potwierdzone rezerwacje na przyszłe wydarzenia.',
      loadError: 'Nie udało się wczytać rezerwacji',
      confirmedToast: 'Rezerwacja potwierdzona. Jesteś na liście!',
      cancelledToast: 'Rezerwacja anulowana.',
      cancelPending: {
        title: 'Anulować tę rezerwację?',
        message: 'Zatrzymane miejsca na „{title}” wrócą do puli dla innych gości.',
        confirm: 'Anuluj rezerwację',
        cancel: 'Zostaw',
      },
      cancelConfirmed: {
        title: 'Anulować rezerwację?',
        message: 'Stracisz miejsce na „{title}”. Tego nie da się cofnąć.',
        confirm: 'Anuluj rezerwację',
        cancel: 'Zostaw rezerwację',
      },
    },
    admin: {
      backEvents: 'Wróć do wydarzeń',
      backManage: 'Wróć do listy wydarzeń',
      eyebrow: 'Studio organizatora',
      create: {
        title: 'Utwórz wydarzenie',
        subtitle: 'Zbierz ludzi razem. My zajmiemy się miejscami.',
        note: 'Wszystkie pola są wymagane, chyba że oznaczono je jako opcjonalne.',
        button: 'Zapisz wydarzenie',
      },
      edit: {
        title: 'Edytuj wydarzenie',
        subtitle: 'Zadbaj o aktualne szczegóły przed kolejnym pełnym wydarzeniem.',
        note: 'Opublikowane · zajęte miejsca: {count} · Zmiany widać od razu.',
        button: 'Zapisz zmiany',
      },
      details: 'Szczegóły wydarzenia',
      titleLabel: 'Nazwa wydarzenia',
      titlePlaceholder: 'np. Indie nights: na żywo w The Loft',
      description: 'Opis',
      optional: '(opcjonalnie)',
      descriptionPlaceholder: 'Dlaczego warto przyjść na to wydarzenie?',
      category: 'Kategoria',
      location: 'Miejsce',
      locationPlaceholder: 'np. Warszawa, Hydrozagadka',
      date: 'Data',
      time: 'Godzina rozpoczęcia',
      seats: 'Liczba miejsc',
      seatsHint: 'Wybierz od 1 do 10 000 miejsc.',
      saveDraft: 'Zapisz szkic',
      cancelEdit: 'Anuluj edycję',
      afterPublish: 'Szczegóły możesz edytować po opublikowaniu.',
      preview: 'Podgląd na żywo',
      previewTitle: 'Nazwa wydarzenia',
      previewLocation: 'Miejsce',
      tipTitle: 'Gotowy na pierwszego gościa?',
      tipText: 'Po opublikowaniu wydarzenie pojawi się na stronie głównej. Goście mogą rezerwować miejsca i potwierdzać je w ciągu 10 minut.',
      yourEvents: 'Twoje wydarzenia',
      colEvent: 'Wydarzenie',
      colDate: 'Data i godzina',
      colSeats: 'Zajęte / wszystkie miejsca',
      colActions: 'Akcje',
      tableNote: 'Liczby miejsc zmieniają się, gdy goście rezerwują i potwierdzają. Edytuj lub usuń wydarzenie przyciskami w wierszu.',
      noEvents: 'Nie ma jeszcze wydarzeń – utwórz pierwsze powyżej.',
      editAction: 'Edytuj',
      deleteAction: 'Usuń',
      editAria: 'Edytuj {title}',
      deleteAria: 'Usuń {title}',
       guests: {
        action: 'Goście',
        aria: 'Lista gości: {title}',
        title: 'Lista gości',
        close: 'Zamknij',
        loading: 'Wczytywanie gości…',
        confirmed: 'Potwierdzone miejsca',
        pending: 'Oczekujące miejsca',
        free: 'Wolne miejsca',
        people: 'Goście',
        emptyTitle: 'Brak rezerwacji',
        emptyText: 'Tu pojawią się goście, którzy zarezerwują miejsca.',
        seats: { one: '{count} miejsce', few: '{count} miejsca', many: '{count} miejsc', other: '{count} miejsc' },
        bookedAt: 'rezerwacja {date}',
      },
      draftSaved: 'Szkic zapisany na tym urządzeniu.',
      draftRestored: 'Przywrócono zapisany szkic.',
      saved: 'Zmiany zapisane.',
      published: 'Wydarzenie opublikowane! Jest już widoczne na stronie głównej.',
      deleted: 'Wydarzenie usunięte.',
      deleteDialog: {
        title: 'Usunąć to wydarzenie?',
        message: '„{title}” i wszystkie jego rezerwacje zostaną usunięte. Goście stracą miejsca. Tego nie da się cofnąć.',
        confirm: 'Usuń wydarzenie',
        cancel: 'Zostaw wydarzenie',
      },
    },
    picker: {
      pickDate: 'Wybierz datę',
      pickTime: 'Wybierz godzinę',
      prevMonth: 'Poprzedni miesiąc',
      nextMonth: 'Następny miesiąc',
      clear: 'Wyczyść',
      today: 'Dziś',
      weekdays: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'],
    },
    fieldErrors: {
      name: 'Imię musi mieć od 2 do 50 znaków.',
      email: 'Podaj poprawny adres e-mail.',
      password: 'Hasło musi mieć co najmniej 8 znaków.',
      passwordRequired: 'Podaj hasło.',
      title: 'Nazwa musi mieć od 3 do 100 znaków.',
      description: 'Opis może mieć maksymalnie 1000 znaków.',
      category: 'Wybierz kategorię.',
      location: 'Miejsce musi mieć od 2 do 100 znaków.',
      startsAt: 'Wybierz datę i godzinę w przyszłości.',
      totalSeats: 'Liczba miejsc musi być od 1 do 10 000.',
      seats: 'Możesz zarezerwować od 1 do 10 miejsc.',
      eventId: 'Nieprawidłowe wydarzenie.',
      body: 'Nieprawidłowe dane.',
    },
    apiErrors: {
      'Invalid email or password': 'Nieprawidłowy e-mail lub hasło.',
      'An account with this email already exists': 'Konto z tym adresem e-mail już istnieje.',
      'Please log in to continue': 'Zaloguj się, aby kontynuować.',
      'User no longer exists': 'To konto już nie istnieje.',
      'Sorry, not enough seats left': 'Niestety, nie ma już tylu wolnych miejsc.',
      'This event has already started': 'To wydarzenie już się rozpoczęło.',
      'Organizer accounts cannot book seats. Use a regular account to make a booking.':
        'Konto organizatora nie może rezerwować miejsc. Użyj zwykłego konta.',
      'This is not your booking': 'To nie jest Twoja rezerwacja.',
      'Event not found': 'Nie znaleziono wydarzenia.',
      'Booking not found': 'Nie znaleziono rezerwacji.',
      'Validation failed': 'Sprawdź poprawność danych.',
      'Invalid JSON in request body': 'Nieprawidłowe dane.',
      'Internal server error': 'Błąd serwera. Spróbuj ponownie później.',
    },
    apiPatterns: {
      seatsBelowBooked: 'Liczba miejsc nie może być mniejsza niż już zajęte ({count}).',
      tooManyLogins: 'Zbyt wiele nieudanych prób logowania. Spróbuj ponownie za {count} min.',
      onlyPending: 'Można potwierdzić tylko oczekującą rezerwację.',
      alreadyStatus: 'Ta rezerwacja jest już {status}.',
      statuses: { pending: 'oczekująca', confirmed: 'potwierdzona', cancelled: 'anulowana', expired: 'wygasła' },
    },
    apiStatus: {
      401: 'Zaloguj się, aby kontynuować.',
      403: 'Nie masz uprawnień do tej akcji.',
      404: 'Nie znaleziono.',
      409: 'Nie można wykonać tej akcji.',
      429: 'Zbyt wiele prób. Spróbuj ponownie później.',
    },
  },
};

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (SUPPORTED.includes(saved)) return saved;
  } catch {}
  return navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

const lang = detectLang();
const pluralRules = new Intl.PluralRules(lang);

export const getLang = () => lang;
export const locale = () => (lang === 'pl' ? 'pl-PL' : 'en-US');

export function setLang(next) {
  if (!SUPPORTED.includes(next) || next === lang) return;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {}
  window.location.reload();
}

const lookup = (dict, key) => key.split('.').reduce((node, part) => node?.[part], dict);

export function t(key, params = {}) {
  let value = lookup(messages[lang], key) ?? lookup(messages.en, key);
  if (value === undefined) return key;
  if (value && typeof value === 'object' && !Array.isArray(value) && 'other' in value) {
    value = value[pluralRules.select(params.count ?? 0)] ?? value.other;
  }
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (match, name) => (params[name] !== undefined ? params[name] : match));
}

export function applyTranslations(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
  root.querySelectorAll('[data-i18n-aria-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)));
}

export function translateApiMessage(message, status) {
  if (lang === 'en') return message;
  const pl = messages.pl;
  if (pl.apiErrors[message]) return pl.apiErrors[message];

  const below = message.match(/^Cannot set totalSeats below already booked seats \((\d+)\)$/);
  if (below) return t('apiPatterns.seatsBelowBooked', { count: below[1] });
  if (message.startsWith('Only pending bookings can be confirmed')) return t('apiPatterns.onlyPending');
  const tooMany = message.match(/^Too many failed login attempts\. Try again in (\d+) minutes?\.$/);
  if (tooMany) return t('apiPatterns.tooManyLogins', { count: tooMany[1] });
  const already = message.match(/^This booking is already (\w+)$/);
  if (already) return t('apiPatterns.alreadyStatus', { status: pl.apiPatterns.statuses[already[1]] ?? already[1] });

  return pl.apiStatus[status] ?? message;
}

export function translateFieldError({ field, message }) {
  if (lang === 'pl' && field === 'password' && message === 'Password is required') {
    return { field, message: t('fieldErrors.passwordRequired') };
  }
  const translated = lookup(messages[lang].fieldErrors, field);
  return { field, message: typeof translated === 'string' ? translated : message };
}