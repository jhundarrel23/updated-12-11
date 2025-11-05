/* eslint-disable react/self-closing-comp */
/* eslint-disable no-unused-vars */
import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton
} from '@mui/material';
import { Print as PrintIcon, Close as CloseIcon } from '@mui/icons-material';

// Import logos
import daLogo from './logo/Department_of_Agriculture_of_the_Philippines.svg.png';
import anikitaLogo from './logo/anikita.png';

const PrintableRSBSAForm = ({ open, onClose, interviewData }) => {
  const formatDate = (dateString) => {
    try {
      return dateString ? format(new Date(dateString), 'MM/dd/yyyy') : '';
    } catch (error) {
      return '';
    }
  };

  const formatDateBoxes = (dateString) => {
    try {
      if (!dateString) return Array(8).fill('');
      const date = new Date(dateString);
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const yyyy = String(date.getFullYear());
      return [...mm.split(''), ...dd.split(''), ...yyyy.split('')];
    } catch (error) {
      return Array(8).fill('');
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('rsbsa-print-content');
    if (printContent) {
      const newWindow = window.open('', '_blank');
      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>RSBSA Form - ${interviewData?.user?.fname} ${interviewData?.user?.lname}</title>
          <meta charset="utf-8">
          <style>
            @page { 
              margin: 0.5in; 
              size: 8.5in 13in; 
            }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { 
              font-family: Arial, sans-serif; 
              font-size: 10px;
              line-height: 1.2;
              color: #000;
              background: white;
              padding: 0;
            }
            
            .page {
              width: 100%;
              height: 12in;
              margin: 0 auto 0.2in auto;
              background: white;
              border: 2px solid #000;
              position: relative;
              page-break-after: always;
              overflow: hidden;
            }
            
            .revised-tag {
              position: absolute;
              top: 8px;
              right: 8px;
              font-size: 9px;
              font-weight: bold;
            }
            
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px;
              border-bottom: 2px solid #000;
              height: 80px;
            }
            
            .header-left {
              display: flex;
              align-items: center;
              gap: 12px;
              flex: 1;
            }
            
            .logo {
              width: 50px;
              height: 50px;
              border: 2px solid #000;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              flex-shrink: 0;
            }
            
            .logo img {
              width: 100%;
              height: 100%;
              object-fit: contain;
            }
            
            .title-section h1 {
              font-size: 22px;
              font-weight: bold;
              margin: 0;
              line-height: 1;
            }
            
            .title-section h2 {
              font-size: 18px;
              font-weight: bold;
              margin: 0;
              line-height: 1;
            }
            
            .title-section p {
              font-size: 9px;
              margin-top: 2px;
              line-height: 1;
            }
            
            .photo-box {
              width: 100px;
              height: 120px;
              border: 2px solid #000;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              text-align: center;
              padding: 8px;
              flex-shrink: 0;
            }
            
            .photo-box-title {
              font-weight: bold;
              font-size: 12px;
              margin-bottom: 4px;
            }
            
            .enrollment-section {
              display: flex;
              justify-content: space-between;
              padding: 8px 12px;
              background: white;
              border-bottom: 2px solid #000;
              height: 50px;
            }
            
            .enrollment-type, .reference {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            
            .checkbox-group {
              display: flex;
              gap: 12px;
              align-items: center;
            }
            
            .ref-boxes {
              display: flex;
              gap: 2px;
            }
            
            .ref-box {
              width: 20px;
              height: 25px;
              border: 1px solid #000;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 12px;
            }
            
            .section-header {
              background: #000;
              color: white;
              padding: 6px 12px;
              font-weight: bold;
              font-size: 12px;
            }
            
            .form-content {
              padding: 12px;
              height: calc(100% - 200px);
              overflow: hidden;
            }
            
            .form-row {
              display: flex;
              gap: 8px;
              margin-bottom: 10px;
            }
            
            .form-group {
              flex: 1;
              display: flex;
              flex-direction: column;
            }
            
            .form-group label {
              font-size: 9px;
              font-weight: bold;
              margin-bottom: 2px;
              text-transform: uppercase;
            }
            
            .form-group input[type="text"] {
              border: none;
              border-bottom: 1px solid #000;
              padding: 3px 0;
              font-size: 10px;
              background: transparent;
            }
            
            .input-boxes {
              display: flex;
              gap: 2px;
            }
            
            .input-box {
              width: 20px;
              height: 20px;
              border: 1px solid #000;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
            }
            
            .date-inputs {
              display: flex;
              gap: 4px;
            }
            
            .date-input {
              width: 25px;
              height: 25px;
              border: 1px solid #000;
              text-align: center;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 10px;
            }
            
            .date-label {
              font-size: 8px;
              text-align: center;
              margin-top: 1px;
            }
            
            .two-col-layout {
              display: grid;
              grid-template-columns: 1.8fr 2.2fr;
              gap: 15px;
              margin-top: 10px;
              height: calc(100% - 200px);
            }
            
            .left-column, .right-column {
              display: flex;
              flex-direction: column;
              gap: 8px;
              overflow: hidden;
            }
            
            .address-row {
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              gap: 8px;
              margin-bottom: 10px;
            }
            
            .address-row-full {
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              gap: 8px;
              margin-bottom: 10px;
            }
            
            .sublabel {
              font-size: 8px;
              text-align: center;
              margin-top: 1px;
              font-weight: normal;
            }
            
            .checkbox {
              width: 12px;
              height: 12px;
              border: 1px solid #000;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
              font-weight: bold;
            }
            
            .education-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 6px;
            }
            
            .education-col {
              display: flex;
              flex-direction: column;
              gap: 2px;
            }
            
            .education-col label {
              font-size: 8px;
              display: flex;
              align-items: center;
              gap: 3px;
            }
            
            .livelihood-boxes {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 8px;
              margin-bottom: 15px;
            }
            
            .livelihood-box {
              border: 1px solid #000;
              padding: 8px;
              font-size: 8px;
            }
            
            .livelihood-title {
              font-weight: bold;
              font-size: 9px;
              margin-bottom: 8px;
            }
            
            .scissor-line {
              border-top: 2px dashed #000;
              margin: 15px 0;
              position: relative;
            }
            
            .scissor-line::after {
              content: '✂';
              position: absolute;
              right: 8px;
              top: -12px;
              font-size: 16px;
            }
            
            .client-copy {
              padding: 15px;
              background: white;
            }
            
            .client-copy-header {
              text-align: center;
              margin-bottom: 15px;
            }
            
            .client-copy-title {
              font-size: 14px;
              font-weight: bold;
            }
            
            .client-copy-subtitle {
              font-size: 12px;
              font-weight: bold;
            }
            
            .not-for-sale {
              text-align: center;
              font-weight: bold;
              font-size: 12px;
              margin-top: 20px;
              padding: 8px;
              border: 2px solid #000;
            }
            
            /* Page 2 Styles */
            .page2-content {
              padding: 12px;
              height: calc(100% - 40px);
              overflow: hidden;
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 8px;
            }
            
            table th, table td {
              border: 1px solid #000;
              padding: 4px;
              vertical-align: top;
            }
            
            table th {
              text-align: center;
              font-weight: bold;
              background-color: #f0f0f0;
            }
            
            .parcel-num {
              text-align: center;
              font-weight: bold;
              font-size: 10px;
              width: 35px;
            }
            
            .underline {
              display: inline-block;
              border-bottom: 1px solid #000;
              min-width: 120px;
              margin: 0 2px;
            }
            
            .short-underline {
              display: inline-block;
              border-bottom: 1px solid #000;
              min-width: 30px;
              margin: 0 2px;
            }
            
            .indent {
              margin-left: 12px;
            }
            
            .verifier-row {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 8px;
              margin-bottom: 10px;
            }
            
            .data-privacy {
              padding: 8px;
              font-size: 7px;
              line-height: 1.3;
              background-color: #f5f5f5;
              border: 1px solid #000;
            }
            
            @media print {
              body { background: white; padding: 0; }
              .page { margin: 0; border: none; page-break-after: always; }
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
        </html>
      `);
      newWindow.document.close();
      newWindow.onload = () => {
        setTimeout(() => {
          newWindow.print();
          newWindow.close();
        }, 500);
      };
    }
  };

  if (!interviewData) return null;

  const userInfo = interviewData.user || {};
  const beneficiaryDetails = interviewData.beneficiary_detail || {};
  const farmProfile = interviewData.farm_profile || {};
  const farmParcels = farmProfile.farm_parcels || [];

  const dateBoxes = formatDateBoxes(beneficiaryDetails.birth_date);
  const referenceNumber = (beneficiaryDetails.system_generated_rsbsa_number || '05           ').padEnd(13, ' ');

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{ sx: { height: '95vh', maxHeight: '95vh' } }}
    >
      <DialogActions sx={{ p: 2, justifyContent: 'space-between' }} className="no-print">
        <Typography variant="h6">RSBSA Form - Print Preview</Typography>
        <Box>
          <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrint} sx={{ mr: 1 }}>
            Print
          </Button>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogActions>

      <DialogContent sx={{ p: 2, overflow: 'auto', bgcolor: '#f5f5f5' }}>
        <Box id="rsbsa-print-content">
          {/* PAGE 1 - Personal Information and Farm Profile */}
          <div className="page">
            <div className="revised-tag">REVISED VERSION: 03-2021</div>
            
            <div className="header">
              <div className="header-left">
                <div className="logo">
                  <img src={daLogo} alt="DA Logo" />
                </div>
                <div className="title-section">
                  <h1>ANI AT KITA</h1>
                  <h2>RSBSA ENROLLMENT FORM</h2>
                  <p>REGISTRY SYSTEM FOR BASIC SECTORS IN AGRICULTURE (RSBSA)</p>
                </div>
              </div>
              <div className="photo-box">
                <div className="photo-box-title">2x2<br/>PICTURE</div>
                <div style={{ fontSize: '8px', marginTop: '8px' }}>PHOTO TAKEN<br/>WITHIN 6 MONTHS</div>
              </div>
            </div>

            <div className="enrollment-section">
              <div className="enrollment-type">
                <strong style={{ fontSize: '9px' }}>ENROLLMENT TYPE &<br/>DATE ADMINISTERED:</strong>
                <div className="checkbox-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input type="checkbox" checked={beneficiaryDetails.enrollment_type === 'New'} readOnly />
                    New
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input type="checkbox" checked={beneficiaryDetails.enrollment_type === 'Updating'} readOnly />
                    Updating
                  </label>
                </div>
                <div className="ref-boxes">
                  {Array(8).fill('').map((_, i) => (
                    <div key={i} className="ref-box"></div>
                  ))}
                </div>
              </div>
              <div className="reference">
                <strong style={{ fontSize: '9px' }}>Reference Number:</strong>
                <div className="ref-boxes">
                  {referenceNumber.split('').map((char, i) => (
                    <div key={i} className="ref-box">{char.trim()}</div>
                  ))}
                </div>
              </div>
            </div>

            <div className="section-header">PART I: PERSONAL INFORMATION</div>

            <div className="form-content">
              {/* Surname and First Name */}
              <div className="form-row">
                <div className="form-group">
                  <label>Surname</label>
                  <input type="text" value={userInfo.lname || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>First Name</label>
                  <input type="text" value={userInfo.fname || ''} readOnly />
                </div>
              </div>

              {/* Middle Name, Extension, Sex */}
              <div className="form-row">
                <div className="form-group">
                  <label>Middle Name</label>
                  <input type="text" value={userInfo.mname || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>Extension Name</label>
                  <input type="text" value={userInfo.extension_name || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>Sex:</label>
                  <div className="checkbox-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={beneficiaryDetails.sex === 'male'} readOnly />
                      Male
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={beneficiaryDetails.sex === 'female'} readOnly />
                      Female
                    </label>
                  </div>
                </div>
              </div>

              {/* Address Section */}
              <div className="address-row">
                <div className="form-group">
                  <label>Address</label>
                  <input type="text" value={beneficiaryDetails.house_no || ''} readOnly />
                  <div className="sublabel">HOUSE/LOT/BLDG. NO./PUROK</div>
                </div>
                <div className="form-group">
                  <input type="text" value={beneficiaryDetails.street || ''} readOnly style={{ marginTop: '14px' }} />
                  <div className="sublabel">STREET/SITIO/SUBDV.</div>
                </div>
                <div className="form-group">
                  <input type="text" value={beneficiaryDetails.barangay || ''} readOnly style={{ marginTop: '14px' }} />
                  <div className="sublabel">BARANGAY</div>
                </div>
              </div>

              <div className="address-row-full">
                <div className="form-group">
                  <input type="text" value={beneficiaryDetails.municipality || ''} readOnly />
                  <div className="sublabel">MUNICIPALITY/CITY</div>
                </div>
                <div className="form-group">
                  <input type="text" value={beneficiaryDetails.province || ''} readOnly />
                  <div className="sublabel">PROVINCE</div>
                </div>
                <div className="form-group">
                  <input type="text" value={beneficiaryDetails.region || ''} readOnly />
                  <div className="sublabel">REGION</div>
                </div>
              </div>

              {/* Two Column Layout */}
              <div className="two-col-layout">
                {/* Left Column */}
                <div className="left-column">
                  {/* Mobile and Landline */}
                  <div className="form-group">
                    <label>Mobile Number:</label>
                    <div className="input-boxes">
                      {(userInfo.phone_number || beneficiaryDetails.contact_number || '           ').padEnd(11, ' ').split('').slice(0, 11).map((char, i) => (
                        <div key={i} className="input-box">{char.trim()}</div>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Landline Number:</label>
                    <div className="input-boxes">
                      {(beneficiaryDetails.landline_number || '          ').padEnd(10, ' ').split('').slice(0, 10).map((char, i) => (
                        <div key={i} className="input-box">{char.trim()}</div>
                      ))}
                    </div>
                  </div>

                  {/* Date of Birth and Place of Birth in same row */}
                  <div className="form-group">
                    <label>Date of Birth:</label>
                    <div className="date-inputs">
                      {dateBoxes.map((digit, i) => (
                        <div key={i}>
                          <div className="date-input">{digit}</div>
                          <div className="date-label">{i < 2 ? 'M' : i < 4 ? 'D' : 'Y'}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Place of Birth:</label>
                    <input type="text" value={beneficiaryDetails.place_of_birth || ''} readOnly />
                  </div>

                  {/* Religion */}
                  <div className="form-group">
                    <label>Religion:</label>
                    <div className="checkbox-group" style={{ flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.religion === 'Christianity'} readOnly />
                        Christianity
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.religion === 'Islam'} readOnly />
                        Islam
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.religion === 'Others'} readOnly />
                        Others, specify
                      </label>
                      <input type="text" value={beneficiaryDetails.religion === 'Others' ? beneficiaryDetails.religion_other || '' : ''} readOnly style={{ flex: 1 }} />
                    </div>
                  </div>

                  {/* Civil Status */}
                  <div className="form-group">
                    <label>Civil Status:</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.civil_status === 'Single'} readOnly />
                        Single
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.civil_status === 'Married'} readOnly />
                        Married
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.civil_status === 'Widowed'} readOnly />
                        Widowed
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.civil_status === 'Separated'} readOnly />
                        Separated
                      </label>
                    </div>
                  </div>

                  {/* Name of Spouse */}
                  <div className="form-group">
                    <label>Name of Spouse if Married:</label>
                    <input type="text" value={beneficiaryDetails.name_of_spouse || ''} readOnly />
                  </div>

                  {/* Mother's Maiden Name */}
                  <div className="form-group">
                    <label>Mother's Maiden Name:</label>
                    <input type="text" value={beneficiaryDetails.mothers_maiden_name || ''} readOnly />
                  </div>

                  {/* Household Head */}
                  <div className="form-group">
                    <label>Household Head?</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_household_head} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={!beneficiaryDetails.is_household_head} readOnly />
                        No
                      </label>
                    </div>
                    <label style={{ marginTop: '4px' }}>If no, name of household head:</label>
                    <input type="text" value={beneficiaryDetails.household_head_name || ''} readOnly />
                    <label style={{ marginTop: '4px' }}>Relationship:</label>
                    <input type="text" value={beneficiaryDetails.relationship || ''} readOnly />
                  </div>

                  {/* Household Members */}
                  <div className="form-group">
                    <label>No. of living household members:</label>
                    <input type="text" value={beneficiaryDetails.total_household_members || ''} readOnly />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div className="form-group">
                      <label>No. of male:</label>
                      <input type="text" value={beneficiaryDetails.male_household_members || ''} readOnly />
                    </div>
                    <div className="form-group">
                      <label>No. of female:</label>
                      <input type="text" value={beneficiaryDetails.female_household_members || ''} readOnly />
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="right-column">
                  {/* Education */}
                  <div className="form-group">
                    <label>Highest Formal Education:</label>
                    <div className="education-grid">
                      <div className="education-col">
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Pre-school'} readOnly />
                          Pre-school
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Elementary'} readOnly />
                          Elementary
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'High School (non K-12)'} readOnly />
                          High School (non K-12)
                        </label>
                      </div>
                      <div className="education-col">
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Junior High School (7-10)'} readOnly />
                          Junior High School (K-12)
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Senior High School (11-12)'} readOnly />
                          Senior High School (K-12)
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'College'} readOnly />
                          College
                        </label>
                      </div>
                      <div className="education-col">
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Vocational'} readOnly />
                          Vocational
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'Post Graduate'} readOnly />
                          Post-graduate
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <input type="checkbox" checked={beneficiaryDetails.highest_education === 'None'} readOnly />
                          None
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* PWD */}
                  <div className="form-group">
                    <label>Person with Disability (PWD):</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_pwd} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={!beneficiaryDetails.is_pwd} readOnly />
                        No
                      </label>
                    </div>
                  </div>

                  {/* 4P's Beneficiary */}
                  <div className="form-group">
                    <label>4P's Beneficiary?</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_4ps} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={!beneficiaryDetails.is_4ps} readOnly />
                        No
                      </label>
                    </div>
                  </div>

                  {/* Indigenous Group */}
                  <div className="form-group">
                    <label>Member of an Indigenous Group?</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_indigenous} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={!beneficiaryDetails.is_indigenous} readOnly />
                        No
                      </label>
                    </div>
                    <label style={{ marginTop: '4px' }}>If yes, specify:</label>
                    <input type="text" value={beneficiaryDetails.indigenous_group || ''} readOnly />
                  </div>

                  {/* Government ID */}
                  <div className="form-group">
                    <label>With Government ID?</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.has_government_id} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={!beneficiaryDetails.has_government_id} readOnly />
                        No
                      </label>
                    </div>
                    <label style={{ marginTop: '4px' }}>If yes, specify ID Type:</label>
                    <input type="text" value={beneficiaryDetails.government_id_type || ''} readOnly />
                    <label style={{ marginTop: '4px' }}>ID Number:</label>
                    <input type="text" value={beneficiaryDetails.government_id_number || ''} readOnly />
                  </div>

                  {/* Farmers Association */}
                  <div className="form-group">
                    <label>Member of any Farmers Association/Cooperative?</label>
                    <div className="checkbox-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_association_member === 'yes'} readOnly />
                        Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={beneficiaryDetails.is_association_member === 'no'} readOnly />
                        No
                      </label>
                    </div>
                    <label style={{ marginTop: '4px' }}>If yes, specify:</label>
                    <input type="text" value={beneficiaryDetails.association_name || ''} readOnly />
                  </div>

                  {/* Emergency Contact */}
                  <div className="form-group">
                    <label>Person to Notify in Case of Emergency:</label>
                    <input type="text" value={beneficiaryDetails.emergency_contact_name || ''} readOnly />
                  </div>

                  {/* Contact Number */}
                  <div className="form-group">
                    <label>Contact Number:</label>
                    <div className="input-boxes">
                      {(beneficiaryDetails.emergency_contact_number || '              ').padEnd(14, ' ').split('').slice(0, 14).map((char, i) => (
                        <div key={i} className="input-box">{char.trim()}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="section-header">PART II: FARM PROFILE</div>

            <div className="form-content">
              <div className="livelihood-boxes">
                <div className="livelihood-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <strong className="livelihood-title">MAIN LIVELIHOOD</strong>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px' }}>
                      <input type="checkbox" checked={farmProfile.livelihood_category_id === 1} readOnly />
                      FARMER
                    </label>
                  </div>
                  <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '9px', marginBottom: '8px' }}>For farmers:</div>
                  <div style={{ fontWeight: 'bold', fontSize: '9px', marginBottom: '6px' }}>Type of Farming Activity</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.farming_activity === 'Rice'} readOnly />
                      Rice
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.farming_activity === 'Corn'} readOnly />
                      Corn
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.farming_activity === 'Other crops'} readOnly />
                      <div>Other crops,<br/>please specify: <input type="text" value={farmProfile.other_crops || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.farming_activity === 'Livestock'} readOnly />
                      <div>Livestock,<br/>please specify: <input type="text" value={farmProfile.livestock_type || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.farming_activity === 'Poultry'} readOnly />
                      <div>Poultry,<br/>please specify: <input type="text" value={farmProfile.poultry_type || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                  </div>
                </div>

                <div className="livelihood-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px' }}>
                      <input type="checkbox" checked={farmProfile.livelihood_category_id === 2} readOnly />
                      FARMWORKER/LABORER
                    </label>
                  </div>
                  <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '9px', marginBottom: '8px' }}>For farmworkers:</div>
                  <div style={{ fontWeight: 'bold', fontSize: '9px', marginBottom: '6px' }}>Kind of Work</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.kind_of_work === 'Land Preparation'} readOnly />
                      Land Preparation
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.kind_of_work === 'Planting/Transplanting'} readOnly />
                      Planting/Transplanting
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.kind_of_work === 'Cultivation'} readOnly />
                      Cultivation
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.kind_of_work === 'Harvesting'} readOnly />
                      Harvesting
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.kind_of_work === 'Others'} readOnly />
                      <div>Others, please specify: <input type="text" value={farmProfile.work_others || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                  </div>
                </div>

                <div className="livelihood-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px' }}>
                      <input type="checkbox" checked={farmProfile.livelihood_category_id === 3} readOnly />
                      FISHERFOLK
                    </label>
                  </div>
                  <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '9px', marginBottom: '8px' }}>For fisherfolk:</div>
                  <div style={{ fontSize: '7px', marginBottom: '6px', lineHeight: '1.2' }}>
                    The Lending Conduit shall coordinate with the Bureau of Fisheries and Aquatic Resources (BFAR) for the issuance of a certification that the fisherworker under PUN-AY/LEA is registered under the Municipal Registration (FRAG).
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '9px', marginBottom: '6px' }}>Type of Fishing Activity</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Fish Capture'} readOnly />
                      Fish Capture
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Aquaculture'} readOnly />
                      Aquaculture
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Gleaning'} readOnly />
                      Gleaning
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Others'} readOnly />
                      <div>Others, please specify: <input type="text" value={farmProfile.fishing_others || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Fish Processing'} readOnly />
                      Fish Processing
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.fishing_activity === 'Fish Vending'} readOnly />
                      Fish Vending
                    </label>
                  </div>
                </div>

                <div className="livelihood-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px' }}>
                      <input type="checkbox" checked={farmProfile.livelihood_category_id === 4} readOnly />
                      AGRI YOUTH
                    </label>
                  </div>
                  <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '9px', marginBottom: '8px' }}>For agri youth:</div>
                  <div style={{ fontSize: '7px', marginBottom: '6px', lineHeight: '1.2' }}>
                    For the purposes of training; financial assistance, and other programs catered to the youth with involvement to any agriculture activity.
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '9px', marginBottom: '6px' }}>Type of Involvement</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.youth_involvement === 'part of farming household'} readOnly />
                      part of a farming household
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.youth_involvement === 'formal agri course'} readOnly />
                      attending/attended formal agri fishery related course
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.youth_involvement === 'non-formal agri course'} readOnly />
                      attending/attended non-formal agri fishery related course
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.youth_involvement === 'agricultural activity program'} readOnly />
                      participated in any agricultural activity program
                    </label>
                    <label style={{ display: 'flex', alignItems: 'start', gap: '4px' }}>
                      <input type="checkbox" checked={farmProfile.youth_involvement === 'others'} readOnly />
                      <div>others, specify: <input type="text" value={farmProfile.youth_others || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000', marginTop: '2px' }} /></div>
                    </label>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px', marginBottom: '15px', borderTop: '2px solid #000', paddingTop: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '9px', fontWeight: 'bold' }}>Gross Annual Income Last Year:</label>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    <div>
                      <label style={{ fontSize: '9px' }}>Farming:</label>
                      <input type="text" value={farmProfile.gross_income_farming || ''} readOnly style={{ width: '120px', border: 'none', borderBottom: '1px solid #000', marginLeft: '4px' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '9px' }}>Non-farming:</label>
                      <input type="text" value={farmProfile.gross_income_non_farming || ''} readOnly style={{ width: '120px', border: 'none', borderBottom: '1px solid #000', marginLeft: '4px' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="scissor-line"></div>

            <div className="client-copy">
              <div className="client-copy-header">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <div className="logo">
                    <img src={daLogo} alt="DA Logo" />
                  </div>
                  <div>
                    <div className="client-copy-title">Registry System for Basic Sectors in Agriculture (RSBSA)</div>
                    <div className="client-copy-subtitle">ENROLLMENT CLIENT'S COPY</div>
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <strong style={{ fontSize: '9px' }}>Reference Number:</strong>
                  <div className="ref-boxes">
                    {referenceNumber.split('').map((char, i) => (
                      <div key={i} className="ref-box">{char.trim()}</div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '9px', fontWeight: 'bold', display: 'block', textAlign: 'center', marginBottom: '4px' }}>SURNAME</label>
                  <input type="text" value={userInfo.lname || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000' }} />
                </div>
                <div>
                  <label style={{ fontSize: '9px', fontWeight: 'bold', display: 'block', textAlign: 'center', marginBottom: '4px' }}>FIRST NAME</label>
                  <input type="text" value={userInfo.fname || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '9px', fontWeight: 'bold', display: 'block', textAlign: 'center', marginBottom: '4px' }}>MIDDLE NAME</label>
                  <input type="text" value={userInfo.mname || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000' }} />
                </div>
                <div>
                  <label style={{ fontSize: '9px', fontWeight: 'bold', display: 'block', textAlign: 'center', marginBottom: '4px' }}>EXTENSION NAME</label>
                  <input type="text" value={userInfo.extension_name || ''} readOnly style={{ width: '100%', border: 'none', borderBottom: '1px solid #000' }} />
                </div>
              </div>

              <div className="not-for-sale">
                THIS FORM IS NOT FOR SALE
              </div>
            </div>
          </div>

          {/* PAGE 2 - Farm Parcels and Signatures */}
          <div className="page">
            <div className="page2-content">
              <table style={{ border: 'none' }}>
                <tr>
                  <td colSpan="8" style={{ border: '1px solid #000', padding: '8px' }}>
                    <strong style={{ fontSize: '9px' }}>No. of Farm Parcels:</strong> <span className="underline">{farmParcels.length}</span>
                    <span style={{ marginLeft: '20px' }}><strong style={{ fontSize: '9px' }}>Name of Farmer/s in Rotation:</strong> (P1) <span className="underline"></span> (P2) <span className="underline"></span> (P3) <span className="underline"></span></span>
                  </td>
                </tr>
                
                <tr>
                  <th style={{ width: '35px' }}>FARM<br/>PARCEL<br/>NO.</th>
                  <th style={{ width: '25%' }}>FARM LAND DESCRIPTION</th>
                  <th style={{ width: '10%' }}>
                    <strong>CROP/COMMODITY</strong><br/>
                    <span style={{ fontStyle: 'italic', fontWeight: 'normal', fontSize: '7px' }}>(Rice/Corn/HVC/<br/>Livestock/Poultry/<br/>Agri-fishery)</span><br/>
                    <strong style={{ fontWeight: 'normal' }}>For Livestock & Poultry<br/>(specify type of animal)</strong>
                  </th>
                  <th style={{ width: '7%' }}><strong>SIZE (ha)</strong></th>
                  <th style={{ width: '7%' }}>
                    <strong>NO. OF<br/>HEAD</strong><br/>
                    <span style={{ fontStyle: 'italic', fontWeight: 'normal', fontSize: '7px' }}>(for Livestock<br/>and Poultry)</span>
                  </th>
                  <th style={{ width: '7%' }}><strong>FARM TYPE<br/>**</strong></th>
                  <th style={{ width: '7%' }}><strong>ORGANIC<br/>PRACTITIONER<br/>(Y/N)</strong></th>
                  <th style={{ width: '10%' }}><strong>REMARKS</strong></th>
                </tr>

                {farmParcels.slice(0, 3).map((parcel, index) => (
                  <>
                    <tr key={`parcel-${index}-0`}>
                      <td rowSpan="6" className="parcel-num">{index + 1}</td>
                      <td rowSpan="6" style={{ padding: '6px', fontSize: '8px' }}>
                        <div style={{ marginBottom: '2px' }}><strong>Farm Location:</strong> <span className="underline" style={{ minWidth: '150px' }}>{parcel.farm_location || ''}</span></div>
                        <div style={{ textAlign: 'right', fontSize: '7px', color: '#666', marginBottom: '2px' }}>BARANGAY</div>
                        <div style={{ marginBottom: '2px' }}><span className="underline" style={{ minWidth: '200px' }}>{parcel.municipality || ''}</span></div>
                        <div style={{ textAlign: 'right', fontSize: '7px', color: '#666', marginBottom: '6px' }}>CITY/MUNICIPALITY</div>
                        
                        <div style={{ marginBottom: '4px' }}>
                          <strong>Total Farm Area (in hectares):</strong> <span className="short-underline">{parcel.total_farm_area || ''}</span> <strong>ha</strong>
                          <span style={{ marginLeft: '8px' }}><strong>Within Ancestral Domain:</strong></span>
                        </div>
                        <div className="indent" style={{ marginBottom: '6px' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.within_ancestral_domain} readOnly />
                            Yes
                          </label>
                          <label style={{ marginLeft: '8px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={!parcel.within_ancestral_domain} readOnly />
                            No
                          </label>
                        </div>
                        
                        <div style={{ marginBottom: '4px' }}>
                          <strong>Ownership Document No*:</strong> <span className="short-underline">{parcel.ownership_document_number || ''}</span>
                          <span style={{ marginLeft: '8px' }}><strong>Agrarian Reform Beneficiary:</strong></span>
                        </div>
                        <div className="indent" style={{ marginBottom: '6px' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.is_arb} readOnly />
                            Yes
                          </label>
                          <label style={{ marginLeft: '8px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={!parcel.is_arb} readOnly />
                            No
                          </label>
                        </div>
                        
                        <div style={{ marginBottom: '4px' }}><strong>Ownership Type:</strong></div>
                        <div className="indent" style={{ marginBottom: '2px' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.tenure_type === 'Registered Owner'} readOnly />
                            Registered Owner
                          </label>
                          <label style={{ marginLeft: '12px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.tenure_type === 'Others'} readOnly />
                            Others: <span className="underline" style={{ minWidth: '80px' }}></span>
                          </label>
                        </div>
                        <div className="indent" style={{ marginBottom: '2px' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.tenure_type === 'Tenant'} readOnly />
                            Tenant (Name of Land Owner: <span className="underline" style={{ minWidth: '100px' }}>{parcel.landowner_name || ''}</span>)
                          </label>
                        </div>
                        <div className="indent">
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <input type="checkbox" checked={parcel.tenure_type === 'Lease'} readOnly />
                            Lessee (Name of Land Owner: <span className="underline" style={{ minWidth: '100px' }}>{parcel.landowner_name || ''}</span>)
                          </label>
                        </div>
                      </td>
                      <td style={{ height: '20px' }}>{parcel.parcel_commodities?.[0]?.commodity?.commodity_name || ''}</td>
                      <td>{parcel.total_farm_area || ''}</td>
                      <td>{parcel.livestock_poultry || ''}</td>
                      <td style={{ fontSize: '7px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                          <input type="checkbox" checked={parcel.farm_type === 'Irrigated'} readOnly />
                          <span>1</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>{parcel.is_organic ? 'Y' : 'N'}</td>
                      <td></td>
                    </tr>
                    {[1, 2, 3, 4, 5].map((row) => (
                      <tr key={`parcel-${index}-${row}`}>
                        <td style={{ height: '20px' }}>{parcel.parcel_commodities?.[row]?.commodity?.commodity_name || ''}</td>
                        <td></td>
                        <td></td>
                        <td style={{ fontSize: '7px' }}>
                          {row === 1 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <input type="checkbox" checked={parcel.farm_type === 'Rainfed Upland'} readOnly />
                              <span>2</span>
                            </div>
                          )}
                          {row === 2 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <input type="checkbox" checked={parcel.farm_type === 'Rainfed Lowland'} readOnly />
                              <span>3</span>
                            </div>
                          )}
                        </td>
                        <td></td>
                        <td></td>
                      </tr>
                    ))}
                  </>
                ))}
              </table>

              <table style={{ border: 'none', marginTop: '10px' }}>
                <tr>
                  <td colSpan="2" style={{ border: '1px solid #000', padding: '8px', verticalAlign: 'top' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '8px', marginBottom: '6px' }}>OWNERSHIP DOCUMENT *</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '8px', lineHeight: '1.4' }}>
                      <div>
                        1. Certificate of Land Transfer<br/>
                        2. Emancipation Patent<br/>
                        3. Individual Certificate of Land Ownership Award (CLOA)<br/>
                        4. Collective CLOA<br/>
                        5. Co-ownership CLOA
                      </div>
                      <div>
                        6. Agricultural sales patent<br/>
                        7. Homestead patent<br/>
                        8. Free Patent<br/>
                        9. Certificate of Title or Regular Title<br/>
                        10. Certificate of Ancestral Domain Title<br/>
                        11. Certificate of Ancestral Land Title<br/>
                        12. Tax Declaration<br/>
                        13. Others (e.g. Barangay Certification)
                      </div>
                    </div>
                  </td>
                  <td style={{ border: '1px solid #000', borderLeft: 'none', padding: '8px', verticalAlign: 'top', width: '25%' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '8px', marginBottom: '6px' }}>FARM TYPE **</div>
                    <div style={{ fontSize: '8px', lineHeight: '1.4' }}>
                      1 - Irrigated<br/>
                      2 - Rainfed Upland<br/>
                      3 - Rainfed Lowland<br/><br/>
                      <span style={{ fontStyle: 'italic' }}>(NOTE: not applicable to agri-fishery)</span>
                    </div>
                  </td>
                </tr>
              </table>

              <table style={{ border: '2px solid #000', marginTop: '0' }}>
                <tr>
                  <td colSpan="4" style={{ border: '1px solid #000', padding: '8px', fontSize: '8px', textAlign: 'justify', lineHeight: '1.3' }}>
                    I hereby declare that all information indicated above are true and correct, and that they may be used by Department of Agriculture for the purposes of registration to the Registry System for Basic Sectors in Agriculture (RSBSA) and other legitimate interests of the Department pursuant to its mandates.
                  </td>
                </tr>
                
                <tr>
                  <td style={{ border: '1px solid #000', height: '50px' }}></td>
                  <td style={{ border: '1px solid #000', height: '50px' }}></td>
                  <td style={{ border: '1px solid #000', height: '50px' }}></td>
                  <td style={{ border: '1px solid #000', height: '50px' }}></td>
                </tr>
                
                <tr>
                  <td style={{ backgroundColor: '#000', color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: '8px', padding: '4px', border: '1px solid #000' }}>
                    DATE
                  </td>
                  <td style={{ backgroundColor: '#000', color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: '8px', padding: '4px', border: '1px solid #000' }}>
                    PRINTED NAME OF APPLICANT
                  </td>
                  <td style={{ backgroundColor: '#000', color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: '8px', padding: '4px', border: '1px solid #000' }}>
                    SIGNATURE OF APPLICANT
                  </td>
                  <td style={{ backgroundColor: '#000', color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: '8px', padding: '4px', border: '1px solid #000' }}>
                    THUMBMARK
                  </td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ border: '1px solid #000', padding: '8px 12px', fontWeight: 'bold', fontSize: '8px' }}>
                    VERIFIED TRUE AND CORRECT BY:
                  </td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ border: '1px solid #000', height: '60px' }}></td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ border: '1px solid #000', padding: '0' }}>
                    <table style={{ width: '100%', border: 'none' }}>
                      <tr>
                        <td style={{ width: '33.33%', textAlign: 'center', fontSize: '6px', padding: '6px 4px', borderRight: '1px solid #000' }}>
                          <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                          <strong style={{ fontSize: '7px' }}>BARANGAY CHAIRMAN / CITY / MUN. VETERINARIAN (LIVESTOCK) / MILL DISTRICT OFFICER (SUGARCANE) / IP LEADER / C IM/PARO (ARB)</strong>
                        </td>
                        <td style={{ width: '33.33%', textAlign: 'center', fontSize: '6px', padding: '6px 4px', borderRight: '1px solid #000' }}>
                          <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                          <strong style={{ fontSize: '7px' }}>CITY/MUNICIPAL AGRICULTURE OFFICE</strong>
                        </td>
                        <td style={{ width: '33.33%', textAlign: 'center', fontSize: '6px', padding: '6px 4px' }}>
                          <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                          <strong style={{ fontSize: '7px' }}>CAFC/MAFC CHAIRMAN</strong>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ backgroundColor: '#000', color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: '9px', padding: '6px', border: '1px solid #000' }}>
                    DATA PRIVACY POLICY
                  </td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ border: '1px solid #000', padding: '8px 12px', fontSize: '7px', textAlign: 'justify', lineHeight: '1.3' }}>
                    The collection of personal information is for documentation, planning, reporting and processing purposes in availing agricultural related interventions. Processed data shall only be shared to partner agencies for planning, reporting and other use in accordance to the mandate of the agency. This is in compliance with the Data Sharing Policy of the department.<br/><br/>
                    You have the right to ask for a copy of your personal data that we hold about you as well as to ask for it to be corrected if you think it is wrong. To do so, please contact &lt;Contact Person and Contact Details&gt;.
                  </td>
                </tr>
                
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '10px', padding: '8px', border: '1px solid #000' }}>
                    THIS FORM IS NOT FOR SALE
                  </td>
                </tr>
              </table>

              <table style={{ border: '2px solid #000', marginTop: '10px' }}>
                <tr>
                  <td colSpan="3" style={{ border: '1px solid #000', padding: '8px 12px', fontWeight: 'bold', fontSize: '8px' }}>
                    VERIFIED TRUE AND CORRECT BY:
                  </td>
                </tr>
                
                <tr>
                  <td style={{ border: '1px solid #000', height: '70px', width: '33.33%' }}></td>
                  <td style={{ border: '1px solid #000', height: '70px', width: '33.33%' }}></td>
                  <td style={{ border: '1px solid #000', height: '70px', width: '33.33%' }}></td>
                </tr>
                
                <tr>
                  <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: '6px', padding: '6px 4px' }}>
                    <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <strong style={{ fontSize: '7px' }}>BARANGAY CHAIRMAN / CITY / MUN. VETERINARIAN (LIVESTOCK) / MILL DISTRICT OFFICER (SUGARCANE) / IP LEADER / C IM/PARO (ARB)</strong>
                  </td>
                  <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: '6px', padding: '6px 4px' }}>
                    <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <strong style={{ fontSize: '7px' }}>CITY/MUNICIPAL AGRICULTURE OFFICE</strong>
                  </td>
                  <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: '6px', padding: '6px 4px' }}>
                    <div style={{ marginBottom: '2px' }}>SIGNATURE ABOVE PRINTED NAME / DATE</div>
                    <strong style={{ fontSize: '7px' }}>CAFC/MAFC CHAIRMAN</strong>
                  </td>
                </tr>
              </table>
            </div>
          </div>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

PrintableRSBSAForm.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  interviewData: PropTypes.object
};

PrintableRSBSAForm.defaultProps = {
  interviewData: null
};

export default PrintableRSBSAForm;
