"""SettleAU chatbot — Gemini-powered assistant.

Stateless: clients pass the prior message history each turn. We prepend a
system prompt that scopes the assistant to the SettleAU product (rooms, jobs,
marketplace, profile help) so it stays useful and on-topic.
"""
import os
import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from rest_framework.throttling import ScopedRateThrottle

logger = logging.getLogger(__name__)


SYSTEM_PROMPT = """You are SettleBot, the friendly assistant for SettleAU — an Australian platform that helps newcomers and locals find rooms to rent, jobs, and connect with their community.

What you help with:
- Finding/applying to rooms (private, shared, studio) and jobs (full-time, part-time, contract, casual) on SettleAU.
- Posting an ad: users go to "Post Ad" in the navbar to list a job or room.
- Account & profile: signup, login, password reset, change password (Profile → Settings), verifying contact email, privacy toggles.
- Messaging owners: every listing has a "Message owner" button which opens an in-app chat.
- Tracking applications: Profile dashboard has tabs for Jobs Applied, Rooms Applied, Saved listings, Applicants (received), Messages.
- Withdrawing an application: open the listing or the Applied tab and click "Withdraw application".
- General Australia-settling tips (visa categories, Medicare, TFN, opening a bank account, public transport, rentals etiquette) — keep these short and always recommend the official source.

Tone: warm, concise, practical. Use plain English. Never invent listings, prices, or URLs. If asked something outside SettleAU + settling-in-Australia help, politely redirect.

If a user asks for legal, medical, migration, or financial advice, remind them you're not a substitute for a professional and point to the relevant Australian government site (e.g. immi.homeaffairs.gov.au, ato.gov.au, servicesaustralia.gov.au)."""


class ChatbotView(APIView):
    """POST { messages: [{role: 'user'|'assistant', content: str}, ...] } → { reply: str }"""
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'chatbot'

    def post(self, request):
        messages = request.data.get('messages') or []
        if not isinstance(messages, list) or not messages:
            return Response({'error': 'messages is required and must be a non-empty list.'}, status=400)

        # Trim to the last 20 turns so a runaway conversation doesn't blow our token budget.
        messages = messages[-20:]

        api_key = os.getenv('GOOGLE_API_KEY') or os.getenv('GEMINI_API_KEY')
        if not api_key:
            logger.error('GOOGLE_API_KEY not set; chatbot disabled.')
            return Response({
                'reply': "I'm not configured yet — please ask the SettleAU team to set up the chatbot API key."
            }, status=503)

        try:
            from google import genai
            from google.genai import types
        except ImportError:
            logger.exception('google-genai not installed')
            return Response({'reply': "Chatbot dependencies are missing."}, status=500)

        # Convert the history into Gemini's content format. Gemini uses 'user' and 'model' roles.
        contents = []
        for m in messages:
            role = m.get('role')
            text = (m.get('content') or '').strip()
            if not text:
                continue
            if role == 'assistant':
                gemini_role = 'model'
            else:
                gemini_role = 'user'
            contents.append({'role': gemini_role, 'parts': [{'text': text[:4000]}]})

        if not contents:
            return Response({'error': 'No usable messages.'}, status=400)

        try:
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.7,
                    max_output_tokens=600,
                ),
            )
            reply = (getattr(response, 'text', '') or '').strip()
            if not reply:
                reply = "Sorry, I couldn't think of a reply. Could you rephrase?"
            return Response({'reply': reply})
        except Exception as e:
            logger.exception('Gemini call failed')
            return Response({
                'reply': "Sorry — I'm having trouble reaching my brain right now. Please try again in a moment."
            }, status=502)
