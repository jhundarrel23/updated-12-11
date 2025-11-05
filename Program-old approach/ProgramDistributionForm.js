
import React from 'react';
import PropTypes from 'prop-types';
import './professional-print-styles.css';

const ProgramDistributionForm = ({ 
  program, 
  beneficiaries = [], 
  formatCurrency, 
  formatDate,
  coordinatorName = "Program Coordinator",
  maoHeadName = "Municipal Agriculture Officer"
}) => {
  const getBeneficiaryName = (beneficiary) => {
    if (beneficiary.beneficiary_name) return beneficiary.beneficiary_name;
    if (beneficiary.full_name) return beneficiary.full_name;
    if (beneficiary.name) return beneficiary.name;
    
    const firstName = beneficiary.firstName || beneficiary.fname;
    const middleName = beneficiary.middleName || beneficiary.mname;
    const lastName = beneficiary.lastName || beneficiary.lname;
    
    if (firstName || middleName || lastName) {
      return [firstName, middleName, lastName].filter(Boolean).join(' ');
    }
    return 'Unknown Beneficiary';
  };

  const getRSBSANumber = (beneficiary) => {
    return beneficiary.rsbsa_number || 
           beneficiary.rsbsaNumber || 
           'Not Available';
  };

  const getBeneficiaryAddress = (beneficiary) => {
    return beneficiary.address || 
           beneficiary.streetPurokBarangay ||
           beneficiary.barangay ||
           '';
  };

  const totalProgramValue = beneficiaries.reduce((total, beneficiary) => {
    return total + (beneficiary.items || []).reduce((sum, item) => 
      sum + (parseFloat(item.total_value) || 0), 0);
  }, 0);

  return (
    <div className="print-content">
      {/* Official Letterhead */}
      <div className="official-letterhead">
        <div className="letterhead-header">
          <div className="logo-section">
            <img src="/static/images/logo/mao-logo.png" alt="MAO Logo" className="official-logo" />
          </div>
          <div className="title-section">
            <h1>MUNICIPAL AGRICULTURE OFFICE</h1>
            <h2>OPOL, MISAMIS ORIENTAL</h2>
            <p className="office-address">Province of Misamis Oriental, Philippines</p>
          </div>
          <div className="logo-section">
            <img src="/static/images/logo/opol-logo.png" alt="Opol Logo" className="official-logo" />
          </div>
        </div>
        <div className="letterhead-divider" />
      </div>

      {/* Document Title */}
      <div className="document-title">
        <h1>AGRICULTURAL SUBSIDY DISTRIBUTION FORM</h1>
        <p className="document-subtitle">Field Distribution Record</p>
      </div>

      {/* Program Information */}
      <div className="program-info-section">
        <div className="info-grid">
          <div className="info-item">
            <label>Program Title:</label>
            <span className="info-value">{program.title}</span>
          </div>
          <div className="info-item">
            <label>Distribution Date:</label>
            <span className="info-value">{formatDate(new Date().toISOString())}</span>
          </div>
          <div className="info-item">
            <label>Program Period:</label>
            <span className="info-value">
              {formatDate(program.start_date)} - {formatDate(program.end_date)}
            </span>
          </div>
          <div className="info-item">
            <label>Total Beneficiaries:</label>
            <span className="info-value">{beneficiaries.length}</span>
          </div>
        </div>
      </div>

      {/* Distribution Table */}
      <div className="distribution-table-section">
        <h2>BENEFICIARY DISTRIBUTION RECORD</h2>
        
        <table className="distribution-table">
          <thead>
            <tr>
              <th style={{ width: '5%' }}>No.</th>
              <th style={{ width: '25%' }}>Beneficiary Name</th>
              <th style={{ width: '15%' }}>RSBSA No.</th>
              <th style={{ width: '15%' }}>Address/Barangay</th>
              <th style={{ width: '20%' }}>Item Received</th>
              <th style={{ width: '10%' }}>Quantity</th>
              <th style={{ width: '10%' }}>Value</th>
              <th style={{ width: '20%' }}>Signature</th>
            </tr>
          </thead>
          <tbody>
            {beneficiaries.map((beneficiary, beneficiaryIndex) => {
              const items = beneficiary.items || [];
              return items.map((item, itemIndex) => (
                <tr key={`${beneficiaryIndex}-${itemIndex}`}>
                  <td className="text-center">
                    {itemIndex === 0 ? beneficiaryIndex + 1 : ''}
                  </td>
                  <td className="beneficiary-name">
                    {itemIndex === 0 ? getBeneficiaryName(beneficiary) : ''}
                  </td>
                  <td className="rsbsa-number">
                    {itemIndex === 0 ? getRSBSANumber(beneficiary) : ''}
                  </td>
                  <td className="address">
                    {itemIndex === 0 ? getBeneficiaryAddress(beneficiary) : ''}
                  </td>
                  <td className="item-name">{item.item_name}</td>
                  <td className="text-center quantity">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="text-right value">
                    {formatCurrency(item.total_value || 0)}
                  </td>
                  <td className="signature-cell">
                    {itemIndex === 0 ? (
                      <div className="signature-line" />
                    ) : (
                      <div className="empty-signature" />
                    )}
                  </td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      {/* Summary Section */}
      <div className="summary-section">
        <div className="summary-grid">
          <div className="summary-item">
            <label>Total Beneficiaries:</label>
            <span className="summary-value">{beneficiaries.length}</span>
          </div>
          <div className="summary-item">
            <label>Total Items Distributed:</label>
            <span className="summary-value">
              {beneficiaries.reduce((sum, b) => sum + (b.items || []).length, 0)}
            </span>
          </div>
          <div className="summary-item">
            <label>Total Program Value:</label>
            <span className="summary-value currency">{formatCurrency(totalProgramValue)}</span>
          </div>
        </div>
      </div>

      {/* Official Signatures */}
      <div className="signatures-section">
        <h2>OFFICIAL SIGNATURES</h2>
        
        <div className="signatures-grid">
          {/* MAO Head Signature */}
          <div className="signature-box">
            <div className="signature-line-large" />
            <div className="signature-name">{maoHeadName}</div>
            <div className="signature-title">Municipal Agriculture Officer</div>
            <div className="signature-date">Date: _______________</div>
          </div>

          {/* Coordinator Signature */}
          <div className="signature-box">
            <div className="signature-line-large" />
            <div className="signature-name">{coordinatorName}</div>
            <div className="signature-title">Program Coordinator</div>
            <div className="signature-date">Date: _______________</div>
          </div>
        </div>
      </div>

      {/* Distribution Notes */}
      <div className="notes-section">
        <h3>DISTRIBUTION NOTES</h3>
        <div className="notes-content">
          <p>1. This form serves as official record of agricultural subsidy distribution.</p>
          <p>2. Beneficiaries must sign to confirm receipt of items.</p>
          <p>3. All items distributed are subject to program guidelines and conditions.</p>
          <p>4. This document must be kept for official records and audit purposes.</p>
        </div>
      </div>

      {/* Footer */}
      <div className="document-footer">
        <div className="footer-content">
          <p><strong>Municipal Agriculture Office - Opol, Misamis Oriental</strong></p>
          <p>Agricultural Subsidy Management System</p>
          <p>Document generated on {formatDate(new Date().toISOString())}</p>
        </div>
      </div>
    </div>
  );
};

ProgramDistributionForm.propTypes = {
  program: PropTypes.object.isRequired,
  beneficiaries: PropTypes.array,
  formatCurrency: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired,
  coordinatorName: PropTypes.string,
  maoHeadName: PropTypes.string
};

export default ProgramDistributionForm;
