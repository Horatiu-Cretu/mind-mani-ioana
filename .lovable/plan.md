# Calendar interactiv și mascotă

## Ce voi schimba
- Înlocuiesc alegerea simplă a datei cu un calendar lunar interactiv. Zilele cu intervale marcate în Google Calendar vor fi vizibile și selectabile, iar zilele fără disponibilitate vor fi dezactivate.
- Consider disponibile doar evenimentele Google Calendar al căror titlu începe cu `DISPONIBIL`. Intervalele ocupate și programările confirmate vor fi eliminate automat din opțiuni.
- Adaug în formular un câmp Instagram obligatoriu și fac numărul de telefon opțional. Aceste date vor apărea și în programarea creată în Google Calendar.
- Păstrez momentan durata standard existentă, fără a afișa durate pe servicii; structura rămâne pregătită pentru duratele diferite pe care le vei defini ulterior.
- Adaug o pisică ilustrată roz pudrat, cu kissy face, în stilul retro pop-art al site-ului. În galerie apare la un interval aleator de 10–30 secunde cu mesajul temporar „Miau, ce alegi?”.
- După confirmare, aceeași pisică apare cu mesajul exact „Ne vedem la programare”.

## Detalii tehnice
- Extind înregistrările de programare cu Instagram și permit lipsa numărului de telefon.
- Citesc evenimentele Google pentru luna vizibilă, detectez ferestrele `DISPONIBIL`, apoi scad intervalele ocupate înainte de afișare și verific din nou intervalul la confirmare.
- Ilustrația pisicii va fi un element grafic local, fără fundal extern sau dependențe de imagini găzduite în altă parte.
- Verific calendarul și animația atât pe desktop, cât și pe mobil.