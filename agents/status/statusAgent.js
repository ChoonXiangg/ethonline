import BaseAgent from '../utils/baseAgent.js';

/**
 * Status Agent
 * Tracks and reports the status of payment requests throughout their lifecycle
 */

class StatusAgent extends BaseAgent {
  constructor(orchestrator = null) {
    super('Status Agent', 'Tracks payment request status');
    this.orchestrator = orchestrator;
  }

  /**
   * Set orchestrator reference
   */
  setOrchestrator(orchestrator) {
    this.orchestrator = orchestrator;
  }

  /**
   * Execute status check
   */
  async execute(input) {
    this.log('Executing status check...');

    const { requestId, employeeId, statusFilter } = input;

    if (requestId) {
      return this.getRequestStatus(requestId);
    } else if (employeeId) {
      return this.getEmployeeRequests(employeeId, statusFilter);
    } else {
      return this.getAllRequests(statusFilter);
    }
  }

  /**
   * Get status of a specific request
   */
  getRequestStatus(requestId) {
    if (!this.orchestrator) {
      throw new Error('Orchestrator not set');
    }

    const request = this.orchestrator.getRequest(requestId);

    if (!request) {
      return {
        requestId,
        found: false,
        message: `Request ${requestId} not found`
      };
    }

    const statusInfo = this.buildStatusInfo(requestId, request);

    this.log(`Status retrieved for request ${requestId}: ${request.status}`);

    return statusInfo;
  }

  /**
   * Get all requests for a specific employee
   */
  getEmployeeRequests(employeeId, statusFilter = null) {
    if (!this.orchestrator) {
      throw new Error('Orchestrator not set');
    }

    const allRequests = [];

    for (const [id, request] of this.orchestrator.requestStore.entries()) {
      const reqEmployeeId = request.jsonPayload?.employee?.id || request.employeeId;

      if (reqEmployeeId === employeeId) {
        if (!statusFilter || request.status === statusFilter) {
          allRequests.push(this.buildStatusInfo(id, request));
        }
      }
    }

    return {
      employeeId,
      requestCount: allRequests.length,
      statusFilter,
      requests: allRequests
    };
  }

  /**
   * Get all requests (optionally filtered by status)
   */
  getAllRequests(statusFilter = null) {
    if (!this.orchestrator) {
      throw new Error('Orchestrator not set');
    }

    const allRequests = [];

    for (const [id, request] of this.orchestrator.requestStore.entries()) {
      if (!statusFilter || request.status === statusFilter) {
        allRequests.push(this.buildStatusInfo(id, request));
      }
    }

    return {
      totalRequests: allRequests.length,
      statusFilter,
      requests: allRequests
    };
  }

  /**
   * Build comprehensive status information
   */
  buildStatusInfo(requestId, request) {
    const status = request.status;
    const timeline = this.buildTimeline(request);
    const nextAction = this.determineNextAction(status);

    return {
      requestId,
      status,
      statusDescription: this.getStatusDescription(status),
      employee: {
        id: request.jsonPayload?.employee?.id || request.employeeId,
        recipientAddress: request.jsonPayload?.employee?.recipientAddress || request.recipientAddress
      },
      payment: {
        totalsByAsset: request.jsonPayload?.payment?.totalsByAsset || [],
        targetChains: request.jsonPayload?.payment?.targetChains || [],
        schedule: request.jsonPayload?.payment?.schedule || {}
      },
      timeline,
      nextAction,
      optimizedRoute: request.optimizedRoute || null,
      transactionHashes: request.jsonPayload?.tracking?.transactionHashes || [],
      error: request.error || null
    };
  }

  /**
   * Build timeline of request events
   */
  buildTimeline(request) {
    const events = [];

    if (request.createdAt) {
      events.push({
        event: 'Request Created',
        timestamp: request.createdAt,
        status: 'pending'
      });
    }

    if (request.jsonPayload?.workflow?.confirmedAt) {
      events.push({
        event: 'Employee Confirmed',
        timestamp: request.jsonPayload.workflow.confirmedAt,
        status: 'confirmed'
      });
    }

    if (request.status === 'approved' || request.status === 'processing' || request.status === 'done') {
      events.push({
        event: 'Financial Department Approved',
        timestamp: request.approvedAt || request.createdAt,
        status: 'approved'
      });
    }

    if (request.status === 'processing' || request.status === 'done') {
      events.push({
        event: 'Route Optimization Completed',
        timestamp: request.optimizationCompletedAt || request.createdAt,
        status: 'processing'
      });
    }

    if (request.status === 'done') {
      events.push({
        event: 'Payment Completed',
        timestamp: request.completedAt,
        status: 'done'
      });
    }

    if (request.status === 'rejected') {
      events.push({
        event: 'Request Rejected',
        timestamp: request.rejectedAt || request.createdAt,
        status: 'rejected'
      });
    }

    if (request.status === 'failed') {
      events.push({
        event: 'Payment Failed',
        timestamp: request.failedAt || request.createdAt,
        status: 'failed',
        error: request.error
      });
    }

    return events;
  }

  /**
   * Get human-readable status description
   */
  getStatusDescription(status) {
    const descriptions = {
      pending: 'Waiting for financial department approval',
      approved: 'Approved and ready for processing',
      processing: 'Transaction in progress',
      done: 'Payment completed successfully',
      rejected: 'Request rejected by financial department',
      failed: 'Payment failed - requires review',
      cancelled: 'Request cancelled by employee'
    };

    return descriptions[status] || 'Unknown status';
  }

  /**
   * Determine next action based on current status
   */
  determineNextAction(status) {
    const actions = {
      pending: 'Awaiting financial department review',
      approved: 'Route optimization in progress',
      processing: 'Transaction execution in progress',
      done: 'No further action required',
      rejected: 'Employee can submit a new request',
      failed: 'Review error and resubmit',
      cancelled: 'No further action required'
    };

    return actions[status] || 'Contact support';
  }

  /**
   * Generate status report for display
   */
  generateStatusReport(statusInfo) {
    let report = '=== Payment Request Status Report ===\n\n';

    report += `Request ID: ${statusInfo.requestId}\n`;
    report += `Status: ${statusInfo.status.toUpperCase()}\n`;
    report += `Description: ${statusInfo.statusDescription}\n\n`;

    report += 'Employee Information:\n';
    report += `  ID: ${statusInfo.employee.id}\n`;
    report += `  Address: ${statusInfo.employee.recipientAddress}\n\n`;

    report += 'Payment Details:\n';
    statusInfo.payment.totalsByAsset.forEach(asset => {
      report += `  - ${asset.amount} ${asset.asset}\n`;
    });
    report += `  Chains: ${statusInfo.payment.targetChains.join(', ')}\n\n`;

    report += 'Timeline:\n';
    statusInfo.timeline.forEach(event => {
      const date = new Date(event.timestamp).toLocaleString();
      report += `  [${date}] ${event.event}\n`;
      if (event.error) {
        report += `    Error: ${event.error}\n`;
      }
    });
    report += '\n';

    report += `Next Action: ${statusInfo.nextAction}\n`;

    if (statusInfo.transactionHashes.length > 0) {
      report += '\nTransaction Hashes:\n';
      statusInfo.transactionHashes.forEach(hash => {
        report += `  - ${hash}\n`;
      });
    }

    report += '\n=====================================\n';

    return report;
  }

  /**
   * Get status statistics
   */
  getStatusStatistics() {
    if (!this.orchestrator) {
      throw new Error('Orchestrator not set');
    }

    const stats = {
      total: 0,
      byStatus: {
        pending: 0,
        approved: 0,
        processing: 0,
        done: 0,
        rejected: 0,
        failed: 0,
        cancelled: 0
      }
    };

    for (const [id, request] of this.orchestrator.requestStore.entries()) {
      stats.total++;
      if (stats.byStatus[request.status] !== undefined) {
        stats.byStatus[request.status]++;
      }
    }

    return stats;
  }

  /**
   * Get pending requests for financial department
   */
  getPendingForApproval() {
    return this.getAllRequests('pending');
  }

  /**
   * Get processing requests
   */
  getProcessingRequests() {
    return this.getAllRequests('processing');
  }

  /**
   * Get completed requests
   */
  getCompletedRequests() {
    return this.getAllRequests('done');
  }
}

export default StatusAgent;
