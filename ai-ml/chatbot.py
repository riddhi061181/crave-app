def chat(message):
    message = message.lower()
    if "track" in message or "order" in message:
        return "Open My orders to follow your latest order in real time."
    if "promo" in message or "discount" in message:
        return "Try CRAVE10 for 10% off or FREESHIP for free delivery."
    if "point" in message:
        return "Earn 20 points after every order and redeem up to 200 points at checkout."
    if "split" in message:
        return "Set the number of people at checkout to calculate each person's share."
    return "I can help with orders, promo codes, loyalty points, and bill splitting."
