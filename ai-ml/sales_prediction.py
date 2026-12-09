from datetime import date, timedelta

def forecast(days=7):
    start = date.today()
    return [
        {"date": (start + timedelta(days=index + 1)).isoformat(), "revenue": 4200 + index * 350}
        for index in range(days)
    ]
