/**
 * API Endpoint: /api/agents/analysis
 * Get financial analysis of payroll history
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
    const { employeeId, query } = req.body;

    // Validate input
    if (!employeeId) {
      return res.status(400).json({ error: 'Employee ID required' });
    }

    if (!query) {
      return res.status(400).json({ error: 'Analysis query required' });
    }

    // Get the analysis
    const result = await system.getAnalysis(employeeId, query);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error in analysis endpoint:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
