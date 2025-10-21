import BaseAgent from '../utils/baseAgent.js';

/**
 * Summary Agent
 * Generates human-readable summaries of payment requests,
 * creates structured JSON payloads, and manages confirmation workflow
 */

class SummaryAgent extends BaseAgent {
  constructor() {
    super('Summary Agent', 'Generates payment summaries and manages confirmations');
  }

  /**
   * Execute summary generation
   */
  async execute(input) {
    this.log('Generating payment summary...');

    const { paymentData } = input;

    // Generate human-readable summary
    const summary = this.generateHumanReadableSummary(paymentData);

    // Create structured JSON payload
    const jsonPayload = this.createPaymentPayload(paymentData);

    // Generate confirmation prompt
    const confirmationPrompt = this.createConfirmationPrompt(summary, jsonPayload);

    const result = {
      timestamp: new Date().toISOString(),
      summary,
      jsonPayload,
      confirmationPrompt,
      requiresConfirmation: true,
      status: 'awaiting_confirmation'
    };

    this.log('Summary generated successfully');

    return result;
  }

  /**
   * Generate human-readable summary
   */
  generateHumanReadableSummary(paymentData) {
    const { paymentDetails, requiredAssets, schedule, recipientAddress, chains } = paymentData;

    let summaryText = '=== Payment Request Summary ===\n\n';

    // Recipient information
    summaryText += `Recipient Address: ${recipientAddress}\n\n`;

    // Payment breakdown
    summaryText += 'Payment Breakdown:\n';
    paymentDetails.forEach((detail, index) => {
      summaryText += `  ${index + 1}. ${detail.amount} ${detail.asset} (${detail.percentage}%) on ${detail.targetChain}\n`;
    });
    summaryText += '\n';

    // Total per asset
    summaryText += 'Total by Asset:\n';
    requiredAssets.forEach(asset => {
      summaryText += `  - ${asset.amount} ${asset.asset}\n`;
    });
    summaryText += '\n';

    // Target chains
    summaryText += `Target Chains: ${chains.join(', ')}\n\n`;

    // Schedule
    summaryText += `Payment Schedule: ${schedule.frequency}`;
    if (schedule.dayOfMonth) {
      summaryText += ` (Day ${schedule.dayOfMonth} of each month)`;
    } else if (schedule.dayOfWeek) {
      summaryText += ` (Day ${schedule.dayOfWeek} of each week)`;
    }
    summaryText += '\n\n';

    summaryText += '=================================\n';

    return summaryText;
  }

  /**
   * Create structured JSON payload for the payment request
   */
  createPaymentPayload(paymentData) {
    const payload = {
      requestMetadata: {
        createdAt: new Date().toISOString(),
        version: '1.0',
        type: 'payroll_request'
      },
      employee: {
        id: paymentData.employeeId,
        recipientAddress: paymentData.recipientAddress
      },
      payment: {
        schedule: paymentData.schedule,
        details: paymentData.paymentDetails.map(detail => ({
          asset: detail.asset,
          amount: detail.amount,
          percentage: detail.percentage,
          targetChain: detail.targetChain,
          estimatedGasFee: this.estimateGasFee(detail.targetChain, detail.asset)
        })),
        totalsByAsset: paymentData.requiredAssets,
        targetChains: paymentData.chains
      },
      status: 'pending',
      workflow: {
        stage: 'summary_confirmation',
        nextStage: 'financial_approval',
        confirmed: false,
        approvedBy: null,
        processedAt: null
      },
      tracking: {
        requestId: null, // Will be assigned by orchestrator
        transactionHashes: [],
        routeOptimization: null
      }
    };

    return payload;
  }

  /**
   * Create confirmation prompt for user
   */
  createConfirmationPrompt(summary, jsonPayload) {
    const prompt = {
      message: 'Please review your payment request:',
      summary,
      details: {
        totalAssets: jsonPayload.payment.totalsByAsset,
        targetChains: jsonPayload.payment.targetChains,
        schedule: jsonPayload.payment.schedule
      },
      question: 'Do you confirm this payment request?',
      options: [
        { value: 'confirm', label: 'Yes, submit this request' },
        { value: 'modify', label: 'No, I want to modify it' },
        { value: 'cancel', label: 'Cancel this request' }
      ],
      warning: 'Once submitted, this request will require approval from the financial department.'
    };

    return prompt;
  }

  /**
   * Process user confirmation
   */
  processConfirmation(userResponse, paymentPayload) {
    this.log(`Processing user confirmation: ${userResponse}`);

    if (userResponse === 'confirm') {
      paymentPayload.workflow.confirmed = true;
      paymentPayload.workflow.confirmedAt = new Date().toISOString();
      paymentPayload.status = 'pending'; // Ready for financial approval

      return {
        status: 'confirmed',
        message: 'Payment request confirmed and submitted for approval',
        payload: paymentPayload,
        nextAction: 'await_financial_approval'
      };
    } else if (userResponse === 'modify') {
      return {
        status: 'modification_requested',
        message: 'Please provide your modifications',
        nextAction: 'restart_coordination'
      };
    } else if (userResponse === 'cancel') {
      paymentPayload.status = 'cancelled';
      paymentPayload.workflow.cancelledAt = new Date().toISOString();

      return {
        status: 'cancelled',
        message: 'Payment request cancelled',
        payload: paymentPayload,
        nextAction: 'none'
      };
    }

    throw new Error(`Invalid confirmation response: ${userResponse}`);
  }

  /**
   * Estimate gas fee for a transaction (simplified)
   */
  estimateGasFee(chain, asset) {
    // Simplified gas fee estimation
    // In production, this would use real-time gas price APIs
    const baseFees = {
      ethereum: { ETH: 0.002, USDC: 0.003, USDT: 0.003 },
      arbitrum: { ETH: 0.0001, USDC: 0.0002, USDT: 0.0002 },
      polygon: { MATIC: 0.01, USDC: 0.02, USDT: 0.02 },
      base: { ETH: 0.0001, USDC: 0.0002, USDT: 0.0002 },
      optimism: { ETH: 0.0001, USDC: 0.0002, USDT: 0.0002 }
    };

    return baseFees[chain]?.[asset] || 0.001;
  }

  /**
   * Format summary for display
   */
  formatSummaryForDisplay(summary, format = 'text') {
    if (format === 'json') {
      return JSON.stringify(summary, null, 2);
    } else if (format === 'html') {
      return this.convertToHtml(summary.summary);
    }

    return summary.summary; // Default text format
  }

  /**
   * Convert text summary to HTML
   */
  convertToHtml(textSummary) {
    return textSummary
      .split('\n')
      .map(line => {
        if (line.startsWith('===')) {
          return `<h3>${line.replace(/=/g, '').trim()}</h3>`;
        } else if (line.trim().endsWith(':') && !line.startsWith(' ')) {
          return `<h4>${line}</h4>`;
        } else if (line.startsWith('  ')) {
          return `<li>${line.trim()}</li>`;
        }
        return `<p>${line}</p>`;
      })
      .join('\n');
  }

  /**
   * Validate summary data completeness
   */
  validateSummary(summaryData) {
    const required = [
      'summary',
      'jsonPayload',
      'confirmationPrompt'
    ];

    for (const field of required) {
      if (!summaryData[field]) {
        throw new Error(`Missing required field in summary: ${field}`);
      }
    }

    // Validate JSON payload structure
    const payload = summaryData.jsonPayload;
    if (!payload.employee?.recipientAddress) {
      throw new Error('Missing recipient address in payload');
    }
    if (!payload.payment?.details || payload.payment.details.length === 0) {
      throw new Error('Missing payment details in payload');
    }

    return true;
  }
}

export default SummaryAgent;
