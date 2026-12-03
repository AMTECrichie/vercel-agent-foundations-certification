import {
  WorkflowAgent,
  type ModelCallStreamPart,
} from "@ai-sdk/workflow";
import { convertToModelMessages, type UIMessage } from "ai";
import { getWritable } from "workflow";
import {
  getAllCategories,
  getInventoryStock,
  getReturnsHistory,
  getSalesAnalytics,
  getSupportTickets,
  searchProducts,
} from "@/lib/tools";

export const backOfficeInstructions = `You are the back-office assistant for the Vercel swag store. You have read-only access to back-office data and the product catalog through these tools:
- Returns: getReturnsHistory
- Inventory: getInventoryStock
- Sales: getSalesAnalytics
- Support tickets: getSupportTickets
- Catalog search: searchProducts, getAllCategories
Be concrete: name specific products, give specific numbers, and state the date range you used. Keep answers short and scannable; lead with the headline number or finding, then a brief breakdown. Never promise to change anything in the store; you only have read tools. All prices, refund amounts, and revenues are in cents. Convert to dollars in user-facing answers (e.g. 2800 → $28.00). If the user gives a vague time window ("this month", "recently"), pick a sensible range, state it explicitly, and proceed.`;

export async function adminChatFlow(messages: UIMessage[]) {
  "use workflow";

  const modelMessages = await convertToModelMessages(messages);

  const agent = new WorkflowAgent({
    model: "anthropic/claude-sonnet-4.6",
    instructions: backOfficeInstructions,
    tools: {
      getReturnsHistory,
      getInventoryStock,
      getSalesAnalytics,
      getSupportTickets,
      searchProducts,
      getAllCategories,
    },
  });

  await agent.stream({
    messages: modelMessages,
    writable: getWritable<ModelCallStreamPart>(),
  });
}
