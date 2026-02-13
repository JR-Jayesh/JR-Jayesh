## TrafficFlow AI (Java Full Stack)

This is a **fully dynamic Java full-stack traffic dashboard**:
- **Backend:** Spring Boot REST API (Java 17)
- **Frontend:** HTML/CSS/JavaScript served by Spring Boot
- **Data flow:** Frontend fetches live records from backend endpoints on a timer

## Features delivered
- Working slide navigation: Dashboard, Analytics, Signals, Predictions.
- Analytics graphs switched to **bar charts**.
- **Record values shown on bars** for each data point.
- Dynamic backend endpoints:
  - `GET /api/summary`
  - `GET /api/signals`
  - `GET /api/timeseries`
  - `GET /api/predictions`
- Google Map markers update from backend signal records.

## Run
```bash
mvn spring-boot:run
```
Then open:
```text
http://localhost:8080
```

## Test
```bash
mvn test
```
