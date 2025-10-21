/**
 * API Endpoint: /api/agents/pending
 * Get all pending payroll requests (for financial department dashboard)
 */

import PayrollAgentSystem from '../../../agents/index.js';

// Initialize the agent system (in production, this would be singleton)
let agentSystem = null;

async function getAgentSystem() {
  if (!agentSystem) {
    agentSystem = new PayrollAgentSystem();
    await agentSystem.initialize();
  }
  return agentSystem;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const system = await getAgentSystem();

    // Get all pending requests
    const pendingRequests = system.getPendingRequests();

    return res.status(200).json({
      success: true,
      data: {
        count: pendingRequests.length,
        requests: pendingRequests
      }
    });

  } catch (error) {
    console.error('Error in pending endpoint:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
