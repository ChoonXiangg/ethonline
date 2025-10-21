/**
 * API Endpoint: /api/agents/payroll
 * Handle employee payroll requests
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
    const employeeInput = req.body;

    // Validate input
    if (!employeeInput) {
      return res.status(400).json({ error: 'Employee input required' });
    }

    // Process the payroll request
    const result = await system.processPayrollRequest(employeeInput);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error in payroll endpoint:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
