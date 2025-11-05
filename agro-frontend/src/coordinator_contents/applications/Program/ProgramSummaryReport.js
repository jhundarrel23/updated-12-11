/* eslint-disable camelcase */
/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';

const ProgramSummaryReport = ({ program, summaryData, formatCurrency, formatDate, beneficiaries = [], daLogoUrl, maoLogoUrl }) => {
  if (!program || !summaryData) return null;

  const getBeneficiaryName = (beneficiary) => {
    if (beneficiary.beneficiary?.user) {
      const { fname, mname, lname, extension_name } = beneficiary.beneficiary.user;
      if (fname || lname) {
        return `${fname || ''} ${mname ? mname + ' ' : ''}${lname || ''} ${extension_name || ''}`.trim();
      }
    }
    if (beneficiary.user?.fname || beneficiary.user?.lname) {
      const { fname, mname, lname } = beneficiary.user;
      return `${fname || ''} ${mname ? mname + ' ' : ''}${lname || ''}`.trim();
    }
    if (beneficiary.full_name) return beneficiary.full_name;
    if (beneficiary.name) return beneficiary.name;
    
    const firstName = beneficiary.firstName || beneficiary.fname;
    const middleName = beneficiary.middleName || beneficiary.mname;
    const lastName = beneficiary.lastName || beneficiary.lname;
    
    return [firstName, middleName, lastName].filter(Boolean).join(' ') || 'Unknown';
  };

  const getRSBSANumber = (beneficiary) => {
    return beneficiary.beneficiary?.system_generated_rsbsa_number ||
           beneficiary.beneficiary?.manual_rsbsa_number ||
           beneficiary.beneficiary?.rsbsa_number ||
           beneficiary.rsbsa_number ||
           beneficiary.rsbsaNumber ||
           'N/A';
  };

  const getBeneficiaryAddress = (beneficiary) => {
    return beneficiary.beneficiary?.barangay ||
           beneficiary.address ||
           beneficiary.barangay ||
           'N/A';
  };

  const calculateDuration = () => {
    try {
      const start = new Date(summaryData.startDate);
      const end = new Date(summaryData.endDate);
      const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      return days === 1 ? '1 day' : `${days} days`;
    } catch {
      return 'N/A';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'distributed': return 'Distributed';
      case 'unclaimed': return 'Unclaimed';
      default: return 'Pending';
    }
  };

  return (
    <div style={{
      fontFamily: "'Times New Roman', Times, serif",
      backgroundColor: 'white',
      width: '8.5in',
      margin: '0 auto',
      padding: '1in',
      boxSizing: 'border-box',
      fontSize: '12pt',
      lineHeight: '1.5',
      color: '#000000'
    }}>
      
      {/* HEADER SECTION - Logos and Title on Same Line */}
      <table style={{ 
        width: '100%', 
        marginBottom: '0.3in',
        borderBottom: '2pt solid #000000',
        paddingBottom: '12pt'
      }}>
        <tbody>
          <tr>
            {/* LEFT LOGO */}
            <td style={{ 
              width: '100px', 
              verticalAlign: 'middle',
              textAlign: 'center'
            }}>
              <img 
                src="/static/images/logo/logo.png" 
                alt="DA Logo" 
                style={{ width: '80px', height: '80px', objectFit: 'contain' }} 
              />
            </td>
            
            {/* CENTER - TITLE AND SUBTITLE */}
            <td style={{ 
              verticalAlign: 'middle',
              textAlign: 'center',
              padding: '0 20px'
            }}>
              <div style={{
                fontSize: '16pt',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                marginBottom: '8pt',
                letterSpacing: '0.5pt'
              }}>
                PROGRAM COMPLETION SUMMARY REPORT
              </div>
              <div style={{ fontSize: '11pt', marginBottom: '4pt' }}>
                Agricultural Subsidy Management System
              </div>
              <div style={{ fontSize: '11pt' }}>
                Municipal Agriculture Office - Opol
              </div>
            </td>
            
            {/* RIGHT LOGO */}
            <td style={{ 
              width: '100px', 
              verticalAlign: 'middle',
              textAlign: 'center'
            }}>
              {maoLogoUrl && (
                <img src={maoLogoUrl} alt="MAO Logo" style={{ width: '80px', height: '80px' }} />
              )}
            </td>
          </tr>
        </tbody>
      </table>

      {/* DOCUMENT INFORMATION */}
      <table style={{ 
        width: '100%', 
        fontSize: '11pt', 
        marginBottom: '0.3in',
        borderCollapse: 'collapse'
      }}>
        <tbody>
          <tr>
            <td style={{ padding: '4pt 0', width: '150px', fontWeight: 'bold' }}>
              Document Type:
            </td>
            <td style={{ padding: '4pt 0' }}>
              Program Completion Report
            </td>
          </tr>
          <tr>
            <td style={{ padding: '4pt 0', fontWeight: 'bold' }}>
              Generated:
            </td>
            <td style={{ padding: '4pt 0' }}>
              {formatDate(summaryData.completedDate)}
            </td>
          </tr>
          <tr>
            <td style={{ padding: '4pt 0', fontWeight: 'bold' }}>
              Program:
            </td>
            <td style={{ padding: '4pt 0' }}>
              {summaryData.programTitle}
            </td>
          </tr>
        </tbody>
      </table>

      {/* SECTION I - PROGRAM OVERVIEW */}
      <div style={{
        fontSize: '14pt',
        fontWeight: 'bold',
        marginTop: '0.3in',
        marginBottom: '12pt'
      }}>
        I. PROGRAM OVERVIEW
      </div>

      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        border: '1pt solid #000000',
        marginBottom: '0.25in',
        fontSize: '12pt'
      }}>
        <tbody>
          <tr>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold',
              width: '30%'
            }}>
              Start Date:
            </td>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000' }}>
              {formatDate(summaryData.startDate)}
            </td>
          </tr>
          <tr>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold'
            }}>
              End Date:
            </td>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000' }}>
              {formatDate(summaryData.endDate)}
            </td>
          </tr>
          <tr>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold'
            }}>
              Duration:
            </td>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000' }}>
              {calculateDuration()}
            </td>
          </tr>
          <tr>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold'
            }}>
              Status:
            </td>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold'
            }}>
              COMPLETED
            </td>
          </tr>
        </tbody>
      </table>

      {/* PROGRAM DESCRIPTION */}
      {summaryData.description && (
        <div style={{ marginBottom: '0.25in' }}>
          <div style={{
            fontSize: '12pt',
            fontWeight: 'bold',
            marginBottom: '8pt'
          }}>
            Program Description:
          </div>
          <div style={{
            fontSize: '12pt',
            lineHeight: '1.5',
            textAlign: 'justify'
          }}>
            {summaryData.description}
          </div>
        </div>
      )}

      {/* SECTION II - KEY PERFORMANCE INDICATORS */}
      <div style={{
        fontSize: '14pt',
        fontWeight: 'bold',
        marginTop: '0.3in',
        marginBottom: '12pt'
      }}>
        II. KEY PERFORMANCE INDICATORS
      </div>

      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        border: '1pt solid #000000',
        marginBottom: '0.25in',
        fontSize: '12pt'
      }}>
        <tbody>
          <tr>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              fontWeight: 'bold',
              width: '50%'
            }}>
              Items Successfully Distributed
            </td>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              textAlign: 'right'
            }}>
              {summaryData.distributedItems}/{summaryData.totalItems}
            </td>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              textAlign: 'right',
              fontWeight: 'bold',
              width: '15%'
            }}>
              {summaryData.distributionRate}%
            </td>
          </tr>
          <tr>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000', fontWeight: 'bold' }}>
              Beneficiaries Served
            </td>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000', textAlign: 'right' }}>
              {summaryData.servedBeneficiaries}/{summaryData.totalBeneficiaries}
            </td>
            <td style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              textAlign: 'right',
              fontWeight: 'bold'
            }}>
              {summaryData.beneficiaryRate}%
            </td>
          </tr>
          <tr>
            <td style={{ padding: '8pt 12pt', border: '1pt solid #000000', fontWeight: 'bold' }}>
              Total Program Value
            </td>
            <td colSpan="2" style={{ 
              padding: '8pt 12pt', 
              border: '1pt solid #000000',
              textAlign: 'right',
              fontWeight: 'bold'
            }}>
              {formatCurrency(summaryData.totalValue)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* SECTION III - BENEFICIARY DISTRIBUTION LIST */}
      {beneficiaries.length > 0 && (
        <div style={{ pageBreakBefore: 'auto' }}>
          <div style={{
            fontSize: '14pt',
            fontWeight: 'bold',
            marginTop: '0.3in',
            marginBottom: '12pt'
          }}>
            III. BENEFICIARY DISTRIBUTION LIST
          </div>

          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            border: '1pt solid #000000',
            fontSize: '10pt',
            marginBottom: '0.25in'
          }}>
            <thead>
              <tr>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>
                  No.
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  Beneficiary Name
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  RSBSA Number
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  Barangay
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  Item Name
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>
                  Qty
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'right'
                }}>
                  Unit Value
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'right'
                }}>
                  Total Value
                </th>
                <th style={{ 
                  padding: '8pt 6pt', 
                  border: '1pt solid #000000',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {beneficiaries.map((beneficiary, bIdx) => {
                const items = beneficiary.items || [];
                if (items.length === 0) return null;
                
                return items.map((item, iIdx) => (
                  <tr key={`${bIdx}-${iIdx}`}>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      textAlign: 'center'
                    }}>
                      {iIdx === 0 ? bIdx + 1 : ''}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000'
                    }}>
                      {iIdx === 0 ? getBeneficiaryName(beneficiary) : ''}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      fontSize: '9pt'
                    }}>
                      {iIdx === 0 ? getRSBSANumber(beneficiary) : ''}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      fontSize: '9pt'
                    }}>
                      {iIdx === 0 ? getBeneficiaryAddress(beneficiary) : ''}
                    </td>
                    <td style={{ padding: '6pt 6pt', border: '1pt solid #000000' }}>
                      {item.item_name || 'N/A'}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      textAlign: 'center'
                    }}>
                      {item.quantity} {item.unit || ''}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      textAlign: 'right'
                    }}>
                      {formatCurrency(item.unit_value || 0)}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      textAlign: 'right'
                    }}>
                      {formatCurrency(item.total_value || 0)}
                    </td>
                    <td style={{ 
                      padding: '6pt 6pt', 
                      border: '1pt solid #000000',
                      textAlign: 'center'
                    }}>
                      {getStatusLabel(item.status)}
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* FOOTER */}
      <div style={{
        marginTop: '0.5in',
        paddingTop: '12pt',
        borderTop: '1pt solid #000000',
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '10pt'
      }}>
        <div>Document Reference: ASMS-{new Date().getFullYear()}-PCR-001</div>
        <div>Page 1 of 1</div>
      </div>
    </div>
  );
};

ProgramSummaryReport.propTypes = {
  program: PropTypes.object.isRequired,
  summaryData: PropTypes.shape({
    programTitle: PropTypes.string,
    completedDate: PropTypes.string,
    totalBeneficiaries: PropTypes.number,
    servedBeneficiaries: PropTypes.number,
    totalItems: PropTypes.number,
    distributedItems: PropTypes.number,
    pendingItems: PropTypes.number,
    totalValue: PropTypes.number,
    startDate: PropTypes.string,
    endDate: PropTypes.string,
    description: PropTypes.string,
    distributionRate: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    beneficiaryRate: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }).isRequired,
  formatCurrency: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired,
  beneficiaries: PropTypes.array,
  daLogoUrl: PropTypes.string,
  maoLogoUrl: PropTypes.string
};

export default ProgramSummaryReport;