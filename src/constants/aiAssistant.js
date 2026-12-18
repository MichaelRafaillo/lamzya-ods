/** In-house ops copilot identity (keep in sync with backend config/ai.php). */
export const AI_ASSISTANT = {
  name: 'Zyra',
  tagline: 'Your Lamzya ops copilot',
  description:
    'Ask Zyra how to run orders, inventory, customers, discounts, and more inside LAMZYA ODS.',
}

export const AI_CHAT_SUGGESTIONS = [
  {
    title: 'Order status',
    prompt: 'Walk me through changing an order status safely.',
  },
  {
    title: 'Inventory check',
    prompt: 'Where do I check and adjust stock for a variant?',
  },
  {
    title: 'Segments & discounts',
    prompt: 'How do customer segments work with discount eligibility?',
  },
  {
    title: 'Packaging',
    prompt: 'What should I verify before packaging an order?',
  },
]
