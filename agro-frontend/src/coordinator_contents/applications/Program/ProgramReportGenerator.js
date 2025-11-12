import React from 'react';

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const ProgramReportGenerator = React.forwardRef(({ program }, ref) => {
  if (!program) {
    return (
      <div style={{ padding: '20px', fontFamily: 'Times New Roman, serif' }}>
        <p>No program data available</p>
      </div>
    );
  }

  const stats = program.beneficiaries?.reduce(
    (acc, ben) => {
      ben.items?.forEach((item) => {
        acc.total++;
        if (item.status === 'distributed' || item.status === 'delivered') acc.distributed++;
        if (item.status === 'pending') acc.pending++;
        if (item.status === 'unclaimed') acc.unclaimed++;
        if (item.status === 'cancelled') acc.cancelled++;
      });
      return acc;
    },
    { total: 0, distributed: 0, pending: 0, unclaimed: 0, cancelled: 0 }
  ) || { total: 0, distributed: 0, pending: 0, unclaimed: 0, cancelled: 0 };

  const progressPercentage = stats.total > 0 
    ? Math.round((stats.distributed / stats.total) * 100) 
    : 0;

  const currentDate = new Date();

  // Get coordinator name with fallback to creator
  const getCoordinatorName = () => {
    if (program.coordinator) {
      const fname = program.coordinator.fname || '';
      const mname = program.coordinator.mname ? program.coordinator.mname.charAt(0) + '.' : '';
      const lname = program.coordinator.lname || '';
      return `${fname} ${mname} ${lname}`.trim().toUpperCase();
    } if (program.creator) {
      const fname = program.creator.fname || '';
      const mname = program.creator.mname ? program.creator.mname.charAt(0) + '.' : '';
      const lname = program.creator.lname || '';
      return `${fname} ${mname} ${lname}`.trim().toUpperCase();
    }
    return '[PROGRAM COORDINATOR NAME]';
  };

  return (
    <div ref={ref} style={{
      backgroundColor: '#fff',
      padding: '20px',
      maxWidth: '8.5in',
      margin: '0 auto',
      fontFamily: '"Times New Roman", Times, serif',
      color: '#000',
      lineHeight: 1.6
    }}>
      <style>{`
        @media print {
          @page {
            size: letter;
            margin: 0.75in;
          }
          body {
            margin: 0;
            padding: 0;
          }
        }
      `}</style>

      {/* Header Section */}
      <div style={{
        textAlign: 'center',
        borderBottom: '3px double #000',
        paddingBottom: '20px',
        marginBottom: '30px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '15px'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            border: '2px solid #000',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            color: '#000',
            fontSize: '12px',
            overflow: 'hidden'
          }}>
            <img 
              src="/static/images/logo/logo.png" 
              alt="MAO Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          </div>
          <div style={{ flex: 1, padding: '0 20px' }}>
            <h1 style={{
              fontSize: '18px',
              fontWeight: 'bold',
              marginBottom: '5px',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}>
              Municipal Agriculture Office
            </h1>
            <h2 style={{
              fontSize: '14px',
              fontWeight: 'normal',
              color: '#333',
              marginBottom: '3px'
            }}>
              Municipality of Opol, Misamis Oriental
            </h2>
            <h2 style={{
              fontSize: '14px',
              fontWeight: 'normal',
              color: '#333',
              marginBottom: '3px'
            }}>
              Region X - Northern Mindanao
            </h2>
          </div>
          <div style={{
            width: '80px',
            height: '80px',
            border: '2px solid #000',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            color: '#000',
            fontSize: '12px',
            overflow: 'hidden'
          }}>
            <img 
              src="/static/images/logo/opol_logo.png" 
              alt="Opol Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          </div>
        </div>
      </div>

      {/* Report Title */}
      <div style={{
        background: '#000',
        color: 'white',
        padding: '12px',
        textAlign: 'center',
        fontSize: '16px',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: '2px',
        margin: '30px 0 20px 0'
      }}>
        Program Distribution Report
      </div>

      {/* Program Information */}
      <div style={{ marginBottom: '25px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '15px',
          marginBottom: '20px'
        }}>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Program Title</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {program.title}
            </div>
          </div>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Program Status</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              ✓ {program.status}
            </div>
          </div>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Location</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {program.barangay || 'All Barangays'}
            </div>
          </div>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Implementation Period</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {formatDate(program.start_date)} - {formatDate(program.end_date)}
            </div>
          </div>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Total Beneficiaries</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {program.beneficiaries?.length || 0} Farmers
            </div>
          </div>
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Report Generated</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {currentDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>
        
        {program.description && (
          <div style={{ borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
            <div style={{
              fontWeight: 'bold',
              fontSize: '11px',
              color: '#000',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>Program Description</div>
            <div style={{ fontSize: '13px', marginTop: '3px', color: '#333' }}>
              {program.description}
            </div>
          </div>
        )}
      </div>

      {/* Statistics Section */}
      <div style={{
        background: '#f5f5f5',
        border: '2px solid #000',
        padding: '15px',
        margin: '25px 0'
      }}>
        <div style={{
          fontWeight: 'bold',
          fontSize: '14px',
          marginBottom: '15px',
          textAlign: 'center',
          textTransform: 'uppercase',
          color: '#000'
        }}>Distribution Summary</div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '10px',
          textAlign: 'center'
        }}>
          <div style={{
            border: '1px solid #666',
            padding: '10px 5px',
            background: 'white'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#000' }}>
              {stats.total}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '5px'
            }}>Total Items</div>
          </div>
          <div style={{
            border: '1px solid #666',
            padding: '10px 5px',
            background: 'white'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#000' }}>
              {stats.distributed}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '5px'
            }}>Distributed</div>
          </div>
          <div style={{
            border: '1px solid #666',
            padding: '10px 5px',
            background: 'white'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#000' }}>
              {stats.pending}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '5px'
            }}>Pending</div>
          </div>
          <div style={{
            border: '1px solid #666',
            padding: '10px 5px',
            background: 'white'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#000' }}>
              {stats.unclaimed}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '5px'
            }}>Unclaimed</div>
          </div>
          <div style={{
            border: '1px solid #666',
            padding: '10px 5px',
            background: 'white'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#000' }}>
              {stats.cancelled}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '5px'
            }}>Cancelled</div>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div style={{ margin: '25px 0' }}>
        <div style={{
          fontWeight: 'bold',
          fontSize: '11px',
          color: '#000',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          marginBottom: '8px'
        }}>OVERALL COMPLETION RATE</div>
        <div style={{
          height: '25px',
          background: '#e0e0e0',
          border: '2px solid #000',
          overflow: 'hidden',
          position: 'relative'
        }}>
          <div style={{
            height: '100%',
            background: '#000',
            width: `${progressPercentage}%`,
            transition: 'width 0.3s ease'
          }} />
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontWeight: 'bold',
            fontSize: '12px',
            color: 'white'
          }}>{progressPercentage}% Completed</div>
        </div>
      </div>

      {/* Beneficiaries List */}
      <div style={{
        fontSize: '14px',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        color: '#000',
        borderBottom: '2px solid #000',
        paddingBottom: '8px',
        margin: '30px 0 15px 0'
      }}>Beneficiary Distribution Details</div>
      
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        marginTop: '15px',
        fontSize: '11px',
        border: '2px solid #000'
      }}>
        <thead>
          <tr>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '5%'
            }}>#</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '20%'
            }}>Beneficiary Name</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '15%'
            }}>RSBSA Number</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '12%'
            }}>Contact</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '20%'
            }}>Items Received</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '10%'
            }}>Quantity</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '10%'
            }}>Status</th>
            <th style={{
              background: '#000',
              color: 'white',
              padding: '10px 8px',
              textAlign: 'left',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '10px',
              letterSpacing: '0.5px',
              border: '1px solid #000',
              width: '8%'
            }}>Date</th>
          </tr>
        </thead>
        <tbody>
          {program.beneficiaries?.map((beneficiary, bIndex) => 
            beneficiary.items?.map((item, iIndex) => {
              const rowNumber = program.beneficiaries
                .slice(0, bIndex)
                .reduce((sum, b) => sum + (b.items?.length || 0), 0) + iIndex + 1;
              const isEvenRow = rowNumber % 2 === 0;
              const bgColor = isEvenRow ? '#f9f9f9' : 'white';
              
              return (
                <tr key={`${beneficiary.id}-${item.id}`}>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {iIndex === 0 ? bIndex + 1 : ''}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {iIndex === 0 ? beneficiary.full_name : ''}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {iIndex === 0 ? beneficiary.rsbsa_number || 'N/A' : ''}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {iIndex === 0 ? beneficiary.contact_number || 'N/A' : ''}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {item.item_name}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {item.quantity} {item.unit}
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    <span style={{
                      display: 'inline-block',
                      fontSize: '10px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      color: '#000'
                    }}>
                      {item.status?.toUpperCase() || 'N/A'}
                    </span>
                  </td>
                  <td style={{
                    padding: '10px 8px',
                    border: '1px solid #ccc',
                    background: bgColor
                  }}>
                    {item.distributed_at ? formatDate(item.distributed_at) : '-'}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Footer Section */}
      <div style={{
        marginTop: '40px',
        paddingTop: '20px',
        borderTop: '2px solid #000'
      }}>
        <p style={{ fontSize: '11px', lineHeight: 1.8, marginBottom: '20px' }}>
          <strong>Remarks:</strong> This report certifies that the above-listed agricultural inputs have been distributed to qualified beneficiaries under the {program.title}. All distributions were conducted in accordance with Municipal Agriculture Office guidelines and local government regulations.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '40px',
          marginTop: '50px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              borderTop: '2px solid #000',
              marginTop: '60px',
              paddingTop: '8px',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>
              {getCoordinatorName()}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '3px'
            }}>Program Coordinator</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              borderTop: '2px solid #000',
              marginTop: '60px',
              paddingTop: '8px',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>
              EDDIE C. MAAPE JR.
            </div>
            <div style={{
              fontSize: '10px',
              color: '#333',
              textTransform: 'uppercase',
              marginTop: '3px'
            }}>Municipal Agriculturist</div>
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          fontSize: '9px',
          color: '#666',
          marginTop: '30px'
        }}>
          Document Reference: MAO-RPT-{currentDate.getFullYear()}-{program.id?.toString().padStart(3, '0')}-{program.barangay?.substring(0, 3).toUpperCase() || 'XXX'} | 
          Generated: {currentDate.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })} {currentDate.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: true 
          })}<br/>
          This is a system-generated report. For inquiries, contact: Municipal Agriculture Office, Opol, Misamis Oriental
        </div>
      </div>
    </div>
  );
});

ProgramReportGenerator.displayName = 'ProgramReportGenerator';

export default ProgramReportGenerator;