"""Pre-record every fixed spoken line with natural neural voices (edge-tts).
Run:  python tools/make_voices.py   -> writes audio/*.mp3 + audio/manifest.json
Keys are "<speaker>|<exact text>"; the game plays the clip when the text matches, else falls back to browser speech.
"""
import asyncio, hashlib, json, os, edge_tts

VOICES = {
    'Radio': 'en-AU-NatashaNeural', 'Uncle Fahad': 'en-US-GuyNeural', 'Phone': 'en-US-ChristopherNeural',
    'Faisal': 'en-US-EricNeural', 'lina': 'en-US-JennyNeural', 'hassan': 'en-GB-OliverNeural', 'agent': 'en-GB-HollieNeural',
}
REACT = ['Great, thank you.', 'Okay, I see.', 'Nice!', 'Perfect.', 'Sorry, could you say a bit more?']
LINES = [
    ('Radio', 'Good evening, drivers! It is very hot today: 42 degrees. Drive safe and drink water!'),
    ('Uncle Fahad', 'Almost there! New city, new apartment, new life.'),
    ('Uncle Fahad', 'In the city, English opens every door: university, jobs, travel.'),
    ('Uncle Fahad', "Don't worry. Use it every day, and you will get better fast."),
    ('Phone', '"Hi! Are you here yet? Come and find me!"'),
    ('Uncle Fahad', 'Look! There it is. Welcome to the city!'),
    ('Faisal', 'Hey, welcome! What can I get you?'),
    ('Faisal', "One flat white. That's 14 riyals. Have a nice day!"),
    ('Faisal', "One Spanish latte. That's 16 riyals. Have a nice day!"),
    ('lina', 'Good morning! Thank you for coming. Please, tell me a little about yourself.'),
    *[('lina', f'Nice. Why do you want to work at {c}?') for c in ['Bluefin Tech', 'Dune Logistics', 'Coral Media']],
    ('lina', 'What are your strengths?'),
    ('lina', 'Let me tell you about the job. We work from Sunday to Thursday, from 8 am to 4 pm. The salary is seven thousand riyals a month.'),
    ('lina', 'Do you have any questions for me?'),
    ('lina', 'Thank you very much. We will email you tomorrow morning.'),
    ('hassan', "Good morning, everyone. Let's start with you. Please introduce yourself: your name, where you are from, what you study, and one hobby."),
    ('hassan', 'Thank you. Now, homework: please read chapter two, and write one paragraph about your dream job. Send it to me by Thursday.'),
    ('hassan', 'Any questions before we finish?'),
    ('hassan', 'Great first class, everyone. See you on Tuesday!'),
    ('agent', 'Good afternoon! Where are you flying to today?'),
    ('agent', 'Can I see your passport, please?'),
    ('agent', 'Do you have any bags to check in?'),
    ('agent', 'Would you like a window seat or an aisle seat?'),
    ('agent', 'Here is your boarding pass. Your gate is B12, and boarding starts at 2:30 pm. Have a nice flight!'),
    ('agent', 'Enjoy your flight!'),
    *[(w, r) for w in ('lina', 'hassan', 'agent') for r in REACT],
]

async def main():
    out = os.path.join(os.path.dirname(__file__), '..', 'audio'); os.makedirs(out, exist_ok=True)
    manifest = {}
    for who, text in LINES:
        key = f'{who}|{text}'; name = hashlib.md5(key.encode()).hexdigest()[:12] + '.mp3'
        path = os.path.join(out, name)
        if not os.path.exists(path):
            await edge_tts.Communicate(text, VOICES[who], rate='-6%').save(path)
        manifest[key] = name
    json.dump(manifest, open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(manifest), 'clips')

asyncio.run(main())
