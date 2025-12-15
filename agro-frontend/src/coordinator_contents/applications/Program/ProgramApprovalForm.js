/* eslint-disable camelcase */
/* eslint-disable no-unused-vars */
import React from 'react';
import PropTypes from 'prop-types';

const ProgramApprovalForm = React.forwardRef(({ program, formatCurrency, formatDate }, ref) => {
  if (!program) return null;

  // Helper functions for beneficiary data
  const getBeneficiaryName = (beneficiary) => {
    if (beneficiary.beneficiary?.user) {
      const { fname, lname } = beneficiary.beneficiary.user;
      if (fname || lname) {
        return `${fname || ''} ${lname || ''}`.trim();
      }
    }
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
    if (beneficiary.beneficiary?.rsbsa_number) {
      return beneficiary.beneficiary.rsbsa_number;
    }
    return beneficiary.rsbsa_number || 
           beneficiary.rsbsaNumber || 
           'Not Set';
  };

  const getBeneficiaryAddress = (beneficiary) => {
    if (beneficiary.beneficiary?.barangay) {
      return beneficiary.beneficiary.barangay;
    }
    return beneficiary.address || 
           beneficiary.streetPurokBarangay ||
           beneficiary.barangay ||
           '';
  };

  const getCoordinatorName = (beneficiary) => {
    if (beneficiary.coordinator) {
      const { fname, mname, lname, extension_name } = beneficiary.coordinator;
      return [fname, mname, lname, extension_name].filter(Boolean).join(' ');
    }
    if (beneficiary.coordinator_name) {
      return beneficiary.coordinator_name;
    }
    return null;
  };

  const getCoordinatorSector = (beneficiary) => {
    if (beneficiary.coordinator?.sector?.sector_name) {
      return beneficiary.coordinator.sector.sector_name;
    }
    if (beneficiary.coordinator_sector) {
      return beneficiary.coordinator_sector;
    }
    return null;
  };

  const groupedBeneficiaries = program.beneficiaries?.reduce((acc, beneficiary) => {
    const referenceCode = beneficiary.reference_code || 
                         beneficiary.application_reference_code;
    
    const beneficiaryKey = referenceCode || 
                          beneficiary.beneficiary?.user?.id || 
                          beneficiary.id ||
                          `temp-${Math.random()}`;
    
    if (!acc[beneficiaryKey]) {
      acc[beneficiaryKey] = {
        ...beneficiary,
        items: [],
        reference_code: referenceCode
      };
    }
    
    if (beneficiary.items && beneficiary.items.length > 0) {
      beneficiary.items.forEach(item => {
        const itemExists = acc[beneficiaryKey].items.some(existingItem => 
          existingItem.id === item.id
        );
        
        if (!itemExists) {
          acc[beneficiaryKey].items.push(item);
        }
      });
    }
    
    return acc;
  }, {}) || {};

  const beneficiaries = Object.values(groupedBeneficiaries);

  const coordinators = beneficiaries.reduce((acc, beneficiary) => {
    const name = getCoordinatorName(beneficiary);
    const sector = getCoordinatorSector(beneficiary);
    
    if (name && !acc.some(c => c.name === name)) {
      acc.push({ name, sector });
    }
    return acc;
  }, []);

  const totalValue = beneficiaries.reduce((sum, b) => 
    sum + (b.items?.reduce((itemSum, item) => itemSum + (item.total_value || 0), 0) || 0), 0
  );

  return (
    <div
      ref={ref}
      style={{
        padding: '24px',
        fontFamily: '"Times New Roman", Times, serif',
        maxWidth: '8.5in',
        margin: '0 auto',
        color: '#000'
      }}
    >
      <style>{`
        @media print {
          @page {
            size: letter;
            margin: 0.5in;
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      {/* Header */}
      <header
        style={{
          textAlign: 'center',
          borderBottom: '3px double #000',
          paddingBottom: '20px',
          marginBottom: '24px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}
        >
          <img
            src="/static/images/logo/logo.png"
            alt="MAO Logo"
            style={{ width: 90, height: 90, objectFit: 'contain' }}
          />
          <div style={{ flex: 1, padding: '0 16px' }}>
            <h1 style={{ fontSize: 18, margin: 0, textTransform: 'uppercase' }}>Municipal Agriculture Office</h1>
            <p style={{ margin: 0, fontSize: 14 }}>Municipality of Opol, Misamis Oriental</p>
            <p style={{ margin: 0, fontSize: 13 }}>Region X - Northern Mindanao</p>
          </div>
          <img
            src="/static/images/logo/opol_logo.png"
            alt="Opol Logo"
            style={{ width: 90, height: 90, objectFit: 'contain' }}
          />
        </div>
        <div
          style={{
            backgroundColor: '#000',
            color: '#fff',
            padding: '10px',
            fontWeight: 'bold',
            letterSpacing: '2px'
          }}
        >
          Agricultural Subsidy Program - Approval & Release Form
        </div>
      </header>

      {/* Program Information */}
      <section style={{ marginBottom: '24px', fontSize: 13, lineHeight: 1.6 }}>
        <h3
          style={{
            textTransform: 'uppercase',
            fontSize: 13,
            marginBottom: 8,
            letterSpacing: '1px',
            borderBottom: '2px solid #000',
            paddingBottom: 4
          }}
        >
          Program Details
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          <div>
            <strong>Program Title:</strong><br />
            {program.title}
          </div>
          <div>
            <strong>Status:</strong><br />
            {program.status?.toUpperCase()}
          </div>
          <div>
            <strong>Target Barangay:</strong><br />
            {program.barangay || 'All Barangays'}
          </div>
          <div>
            <strong>Total Beneficiaries:</strong><br />
            {beneficiaries.length}
          </div>
          <div>
            <strong>Start Date:</strong><br />
            {formatDate(program.start_date)}
          </div>
          <div>
            <strong>End Date:</strong><br />
            {formatDate(program.end_date)}
          </div>
          <div>
            <strong>Created By:</strong><br />
            {program.creator ? `${program.creator.fname} ${program.creator.lname}` : 'Unknown'}
          </div>
          <div>
            <strong>Approved By:</strong><br />
            {program.approver ? `${program.approver.fname} ${program.approver.lname}` : 'Pending Approval'}
          </div>
        </div>
        {program.description && (
          <div style={{ marginTop: '12px' }}>
            <strong>Description:</strong><br />
            {program.description}
          </div>
        )}
      </section>

      {/* Summary Box */}
      <section
        style={{
          border: '1px solid #000',
          padding: '14px',
          marginBottom: '24px',
          backgroundColor: '#f9f9f9'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <div>
            <strong>Total Beneficiaries:</strong><br />
            {beneficiaries.length}
          </div>
          <div>
            <strong>Total Items:</strong><br />
            {beneficiaries.reduce((sum, b) => sum + (b.items?.length || 0), 0)}
          </div>
          <div>
            <strong>Total Program Value:</strong><br />
            {formatCurrency(totalValue)}
          </div>
        </div>
      </section>

      {/* Beneficiary List */}
      <section style={{ marginBottom: '24px' }}>
        <h3
          style={{
            textTransform: 'uppercase',
            fontSize: 13,
            marginBottom: 8,
            letterSpacing: '1px',
            borderBottom: '2px solid #000',
            paddingBottom: 4
          }}
        >
          Beneficiary List & Item Distribution
        </h3>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 11,
            border: '1px solid #000'
          }}
        >
          <thead>
            <tr>
              {['#', 'Beneficiary Name', 'RSBSA Number', 'Barangay', 'Item Name', 'Quantity', 'Unit Value', 'Total Value'].map((header) => (
                <th
                  key={header}
                  style={{
                    backgroundColor: '#000',
                    color: '#fff',
                    padding: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    border: '1px solid #000',
                    fontSize: 10
                  }}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {beneficiaries.map((beneficiary, beneficiaryIndex) => {
              const items = beneficiary.items || [];
              return items.map((item, itemIndex) => (
                <tr key={`${beneficiaryIndex}-${itemIndex}`}>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'center' }}>
                    {itemIndex === 0 ? beneficiaryIndex + 1 : ''}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: itemIndex === 0 ? 600 : 400 }}>
                    {itemIndex === 0 ? getBeneficiaryName(beneficiary) : ''}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', fontFamily: 'monospace', fontSize: 10 }}>
                    {itemIndex === 0 ? getRSBSANumber(beneficiary) : ''}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', color: '#555' }}>
                    {itemIndex === 0 ? getBeneficiaryAddress(beneficiary) : ''}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px' }}>{item.item_name}</td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'center', fontWeight: 600 }}>
                    {item.quantity} {item.unit}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                    {formatCurrency(item.unit_value || 0)}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                    {formatCurrency(item.total_value || 0)}
                  </td>
                </tr>
              ));
            })}
            <tr>
              <td
                colSpan={7}
                style={{
                  border: '1px solid #000',
                  padding: '10px',
                  textAlign: 'right',
                  fontWeight: 'bold',
                  backgroundColor: '#f3f3f3'
                }}
              >
                TOTAL PROGRAM VALUE
              </td>
              <td
                style={{
                  border: '1px solid #000',
                  padding: '10px',
                  textAlign: 'right',
                  fontWeight: 'bold',
                  backgroundColor: '#f3f3f3'
                }}
              >
                {formatCurrency(totalValue)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Coordinators Section */}
      {coordinators.length > 0 && (
        <section style={{ marginBottom: '24px' }}>
          <h3
            style={{
              textTransform: 'uppercase',
              fontSize: 13,
              marginBottom: 8,
              letterSpacing: '1px',
              borderBottom: '2px solid #000',
              paddingBottom: 4
            }}
          >
            Program Coordinators
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {coordinators.map((coordinator, index) => (
              <div
                key={index}
                style={{
                  border: '2px solid #000',
                  padding: '12px',
                  minHeight: '100px'
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
                  {coordinator.sector || 'Coordinator'}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                  {coordinator.name}
                </div>
                <div style={{ borderTop: '1px solid #333', paddingTop: 8, marginTop: 24 }}>
                  <div style={{ fontSize: 10 }}>Signature & Date: _________________</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Authorization Section */}
      <section style={{ marginBottom: '24px' }}>
        <h3
          style={{
            textTransform: 'uppercase',
            fontSize: 13,
            marginBottom: 8,
            letterSpacing: '1px',
            borderBottom: '2px solid #000',
            paddingBottom: 4
          }}
        >
          Authorization & Signatures
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
          <div
            style={{
              border: '2px solid #000',
              padding: '12px',
              minHeight: '100px'
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
              Program Creator
            </div>
            <div style={{ fontSize: 11, marginBottom: 8 }}>
              {program.creator ? `${program.creator.fname} ${program.creator.lname}` : 'N/A'}
            </div>
            <div style={{ borderTop: '1px solid #333', paddingTop: 8, marginTop: 24 }}>
              <div style={{ fontSize: 10 }}>Signature & Date: _________________</div>
            </div>
          </div>
          <div
            style={{
              border: '2px solid #000',
              padding: '12px',
              minHeight: '100px'
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
              Approving Officer
            </div>
            <div style={{ fontSize: 11, marginBottom: 8 }}>
              {program.approver ? `${program.approver.fname} ${program.approver.lname}` : 'Pending Assignment'}
            </div>
            <div style={{ borderTop: '1px solid #333', paddingTop: 8, marginTop: 24 }}>
              <div style={{ fontSize: 10 }}>Signature & Date: _________________</div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Approval Section */}
      <section style={{ marginBottom: '24px' }}>
        <div
          style={{
            border: '2px solid #000',
            padding: '16px',
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 16 }}>
            MUNICIPAL AGRICULTURIST
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
            EDDIE C. MAAPE JR.
          </div>
          <div style={{ borderTop: '1px solid #333', paddingTop: 8, marginTop: 32, fontSize: 10 }}>
            Signature over Printed Name & Date
          </div>
        </div>
      </section>

      {/* Certification */}
      <section style={{ fontSize: 11, lineHeight: 1.8 }}>
        <p>
          <strong>Certification:</strong> This document serves as official authorization for the agricultural subsidy 
          program distribution. All beneficiaries listed herein have been verified and approved through the OGri Connect 
          system in accordance with the guidelines of the Municipal Agriculture Office.
        </p>
        <div style={{ textAlign: 'center', fontSize: 10, color: '#666', marginTop: '24px' }}>
          This is a system-generated document. For verification, contact the Municipal Agriculture Office, Opol, Misamis Oriental.
          <br />
          Generated on {formatDate(new Date().toISOString())}
        </div>
      </section>
    </div>
  );
});

ProgramApprovalForm.displayName = 'ProgramApprovalForm';

ProgramApprovalForm.propTypes = {
  program: PropTypes.object.isRequired,
  formatCurrency: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired
};

export default ProgramApprovalForm;