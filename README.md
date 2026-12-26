<<<<<<< HEAD
<<<<<<< HEAD
# Material-Check
Predictive inspection platform for mechanical workshops. Spring Boot 3 (Java 17) + HTML/CSS/JS. Orange and black theme.

## Run
    mvn spring-boot:run          # http://localhost:8080
    # or: docker build -t material-check . && docker run -p 8080:8080 material-check
Delete the ./data folder once if you ran an older version.

**Demo login:** demo@materialcheck.com / demo123 (or register your own shop)

## Enable the Claude AI advisor (optional)
    export ANTHROPIC_API_KEY=your_key      # Windows: setx ANTHROPIC_API_KEY your_key
Without a key the "Ask AI Advisor" button shows the rule-engine verdict.

## Features
- Register / login (BCrypt passwords, token-protected API)
- Dashboard: KPIs, action donut, health by part, urgent alerts
- Inspection form -> health score, remaining life, cost, next inspection date
- Wear forecast: days until the 70% wear limit
- Claude AI second opinion with rule-engine fallback
- Nearby Suppliers: live OpenStreetMap map, real shops near you or any city, filtered per part type
- Records with search/filter, edit, delete, Excel export (single/all), printable report
- Unit tests, Dockerfile, H2 console at /h2-console

## Notes
- Suppliers use OpenStreetMap (Leaflet, Overpass, Nominatim): free, no key, needs internet. Coverage varies by area.
- Data is shared across all logged-in users of the shop. Per-user data isolation is the next step.
=======
# Mat-Check
>>>>>>> 75bb811e5d9e7fed5f1abeef3d9f8eedbd790798
=======
# Material-Check
>>>>>>> 1162824f9fb38cadfb8f339471a4949ea2cbcf5b
