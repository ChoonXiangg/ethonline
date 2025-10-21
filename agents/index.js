/**
 * ASI Alliance Agent System - Main Entry Point
 * Autonomous Cross-Chain Payroll & Treasury Management
 */

import AgentOrchestrator from './utils/agentOrchestrator.js';
import TreasuryAgent from './treasury/treasuryAgent.js';
import CoordinatorAgent from './coordinator/coordinatorAgent.js';
import SummaryAgent from './summary/summaryAgent.js';
import RouteOptimizerAgent from './route-optimizer/routeOptimizerAgent.js';
import StatusAgent from './status/statusAgent.js';
import FinancialAnalysisAgent from './financial-analysis/financialAnalysisAgent.js';

/**
 * Initialize and configure the multi-agent system
 */
class PayrollAgentSystem {
  constructor() {
    this.orchestrator = new AgentOrchestrator();
    this.agents = {};
    this.initialized = false;
  }

  /**
   * Initialize all agents
   * @param {Object} treasuryBalances - Real treasury balances from on-chain data (required for production)
   */
  async initialize(treasuryBalances = null) {
    console.log('Initializing ASI Payroll Agent System...');

    // Create agent instances
    // IMPORTANT: treasuryBalances should come from real on-chain RPC calls in production
    this.agents.treasury = new TreasuryAgent(treasuryBalances);
    this.agents.coordinator = new CoordinatorAgent();
    this.agents.summary = new SummaryAgent();
    this.agents.routeOptimizer = new RouteOptimizerAgent();
    this.agents.status = new StatusAgent(this.orchestrator);
    this.agents.financialAnalysis = new FinancialAnalysisAgent();

    // Register agents with orchestrator
    this.orchestrator.registerAgent('treasury', this.agents.treasury);
    this.orchestrator.registerAgent('coordinator', this.agents.coordinator);
    this.orchestrator.registerAgent('summary', this.agents.summary);
    this.orchestrator.registerAgent('route-optimizer', this.agents.routeOptimizer);
    this.orchestrator.registerAgent('status', this.agents.status);
    this.orchestrator.registerAgent('financial-analysis', this.agents.financialAnalysis);

    this.initialized = true;
    console.log('ASI Payroll Agent System initialized successfully');
    console.log(`Registered agents: ${Object.keys(this.agents).join(', ')}`);

    return this;
  }

  /**
   * Process employee payroll request (main entry point for employees)
   */
  async processPayrollRequest(employeeInput) {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    console.log('\n=== Processing Employee Payroll Request ===');

    try {
      const result = await this.orchestrator.executePayrollWorkflow(employeeInput);
      console.log(`Request submitted successfully. Request ID: ${result.requestId}`);
      return result;
    } catch (error) {
      console.error('Error processing payroll request:', error);
      throw error;
    }
  }

  /**
   * Approve or reject a request (financial department interface)
   */
  async approveRequest(requestId, approved = true) {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    console.log(`\n=== ${approved ? 'Approving' : 'Rejecting'} Request ${requestId} ===`);

    try {
      const result = await this.orchestrator.executeApprovalWorkflow(requestId, approved);
      console.log(`Request ${requestId} ${result.status}`);
      return result;
    } catch (error) {
      console.error('Error processing approval:', error);
      throw error;
    }
  }

  /**
   * Check status of a request
   */
  async checkStatus(requestId) {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    return await this.orchestrator.checkRequestStatus(requestId);
  }

  /**
   * Get financial analysis
   */
  async getAnalysis(employeeId, query) {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    return await this.orchestrator.getFinancialAnalysis(employeeId, query);
  }

  /**
   * Get all pending requests (for financial department dashboard)
   */
  getPendingRequests() {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    return this.orchestrator.getPendingRequests();
  }

  /**
   * Get system health status
   */
  getSystemHealth() {
    if (!this.initialized) {
      throw new Error('System not initialized. Call initialize() first.');
    }

    return {
      initialized: this.initialized,
      agents: this.orchestrator.getAllAgents(),
      totalRequests: this.orchestrator.requestStore.size,
      pendingRequests: this.orchestrator.getPendingRequests().length
    };
  }

  /**
   * Get orchestrator instance (for advanced usage)
   */
  getOrchestrator() {
    return this.orchestrator;
  }

  /**
   * Get specific agent (for advanced usage)
   */
  getAgent(agentName) {
    return this.agents[agentName];
  }
}

// Export the system
export default PayrollAgentSystem;

// Also export individual agents for direct usage if needed
export {
  AgentOrchestrator,
  TreasuryAgent,
  CoordinatorAgent,
  SummaryAgent,
  RouteOptimizerAgent,
  StatusAgent,
  FinancialAnalysisAgent
};
