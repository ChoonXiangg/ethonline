/**
 * API Endpoint: /api/agents/approve
 * Handle approval/rejection of payroll requests by financial department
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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const system = await getAgentSystem();
    const { requestId, approved } = req.body;

    // Validate input
    if (!requestId) {
      return res.status(400).json({ error: 'Request ID required' });
    }

    if (approved === undefined) {
      return res.status(400).json({ error: 'Approval status required' });
    }

    // Process the approval
    const result = await system.approveRequest(requestId, approved);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error in approve endpoint:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
