/**
 * Agent Orchestrator
 * Manages the workflow and communication between all ASI agents
 */

class AgentOrchestrator {
  constructor() {
    this.agents = new Map();
    this.workflowState = {
      currentAgent: null,
      workflowData: {},
      history: []
    };
    this.requestStore = new Map(); // Store for all payroll requests
  }

  /**
   * Register an agent with the orchestrator
   */
  registerAgent(agentName, agentInstance) {
    this.agents.set(agentName, agentInstance);
    console.log(`Agent registered: ${agentName}`);
  }

  /**
   * Get an agent by name
   */
  getAgent(agentName) {
    if (!this.agents.has(agentName)) {
      throw new Error(`Agent not found: ${agentName}`);
    }
    return this.agents.get(agentName);
  }

  /**
   * Execute a specific agent
   */
  async executeAgent(agentName, input) {
    const agent = this.getAgent(agentName);
    this.workflowState.currentAgent = agentName;

    try {
      agent.setStatus('executing');
      const result = await agent.execute(input);
      agent.setStatus('completed');
      agent.lastExecution = new Date().toISOString();

      // Record in history
      this.workflowState.history.push({
        agent: agentName,
        timestamp: new Date().toISOString(),
        input,
        output: result,
        status: 'success'
      });

      return result;
    } catch (error) {
      agent.recordError(error);
      agent.setStatus('error');

      this.workflowState.history.push({
        agent: agentName,
        timestamp: new Date().toISOString(),
        input,
        error: error.message,
        status: 'failed'
      });

      throw error;
    }
  }

  /**
   * Execute the full payroll workflow
   */
  async executePayrollWorkflow(employeeInput) {
    try {
      console.log('Starting payroll workflow...');

      // Step 1: Treasury Agent - Check balances
      const treasuryResult = await this.executeAgent('treasury', {
        checkBalance: true,
        requiredAssets: employeeInput.requestedAssets || []
      });

      // Step 2: Coordinator Agent - Collect and structure payment details
      const coordinatorResult = await this.executeAgent('coordinator', {
        employeeInput,
        treasuryStatus: treasuryResult
      });

      // Step 3: Summary Agent - Generate summary and request confirmation
      const summaryResult = await this.executeAgent('summary', {
        paymentData: coordinatorResult
      });

      // Store the request with pending status
      const requestId = this.generateRequestId();
      this.storeRequest(requestId, {
        ...summaryResult,
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      return {
        requestId,
        summary: summaryResult,
        message: 'Request submitted. Waiting for financial department approval.'
      };

    } catch (error) {
      console.error('Workflow failed:', error);
      throw error;
    }
  }

  /**
   * Execute approval workflow (called by financial department)
   */
  async executeApprovalWorkflow(requestId, approved) {
    const request = this.getRequest(requestId);

    if (!request) {
      throw new Error(`Request not found: ${requestId}`);
    }

    if (!approved) {
      request.status = 'rejected';
      this.updateRequest(requestId, request);
      return {
        requestId,
        status: 'rejected',
        message: 'Request rejected by financial department'
      };
    }

    try {
      // Update status to approved
      request.status = 'approved';
      this.updateRequest(requestId, request);

      // Step 4: Route Optimizer Agent - Find optimal execution paths
      const routeResult = await this.executeAgent('route-optimizer', {
        requests: [request]
      });

      // Execute the optimized routes (this would integrate with Avail)
      // For now, we'll simulate the execution
      request.status = 'processing';
      request.optimizedRoute = routeResult;
      this.updateRequest(requestId, request);

      // Simulate transaction execution
      await this.simulateTransactionExecution(routeResult);

      // Mark as done
      request.status = 'done';
      request.completedAt = new Date().toISOString();
      this.updateRequest(requestId, request);

      return {
        requestId,
        status: 'done',
        message: 'Payment processed successfully',
        details: routeResult
      };

    } catch (error) {
      request.status = 'failed';
      request.error = error.message;
      this.updateRequest(requestId, request);
      throw error;
    }
  }

  /**
   * Check status of a request
   */
  async checkRequestStatus(requestId) {
    const agent = this.getAgent('status');
    return await this.executeAgent('status', { requestId });
  }

  /**
   * Get financial analysis
   */
  async getFinancialAnalysis(employeeId, query) {
    const agent = this.getAgent('financial-analysis');
    return await this.executeAgent('financial-analysis', {
      employeeId,
      query,
      requestHistory: Array.from(this.requestStore.values())
    });
  }

  /**
   * Store a payroll request
   */
  storeRequest(requestId, requestData) {
    this.requestStore.set(requestId, requestData);
  }

  /**
   * Get a payroll request
   */
  getRequest(requestId) {
    return this.requestStore.get(requestId);
  }

  /**
   * Update a payroll request
   */
  updateRequest(requestId, requestData) {
    this.requestStore.set(requestId, requestData);
  }

  /**
   * Get all pending requests (for financial department view)
   */
  getPendingRequests() {
    const pending = [];
    for (const [id, request] of this.requestStore.entries()) {
      if (request.status === 'pending') {
        pending.push({ requestId: id, ...request });
      }
    }
    return pending;
  }

  /**
   * Generate unique request ID
   */
  generateRequestId() {
    return `REQ-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Simulate transaction execution (placeholder for Avail integration)
   */
  async simulateTransactionExecution(routeData) {
    // This would integrate with Avail Nexus SDK
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Transaction executed successfully');
        resolve();
      }, 1000);
    });
  }

  /**
   * Get workflow state
   */
  getWorkflowState() {
    return this.workflowState;
  }

  /**
   * Get all registered agents
   */
  getAllAgents() {
    const agentList = [];
    for (const [name, agent] of this.agents.entries()) {
      agentList.push(agent.getHealth());
    }
    return agentList;
  }

  /**
   * Reset workflow state
   */
  resetWorkflow() {
    this.workflowState = {
      currentAgent: null,
      workflowData: {},
      history: []
    };
  }
}

export default AgentOrchestrator;
