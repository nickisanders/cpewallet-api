-- Insert study fields (CPE fields of study)
-- Technical Learning Activities
INSERT INTO study_field (name, type, "createdAt", "updatedAt") VALUES
  ('Accounting', 'TECHNICAL', NOW(), NOW()),
  ('Accounting (Governmental)', 'TECHNICAL', NOW(), NOW()),
  ('Auditing', 'TECHNICAL', NOW(), NOW()),
  ('Auditing (Governmental)', 'TECHNICAL', NOW(), NOW()),
  ('Business Law', 'TECHNICAL', NOW(), NOW()),
  ('Economics', 'TECHNICAL', NOW(), NOW()),
  ('Finance', 'TECHNICAL', NOW(), NOW()),
  ('Information Technology', 'TECHNICAL', NOW(), NOW()),
  ('Management Services', 'TECHNICAL', NOW(), NOW()),
  ('Regulatory Ethics', 'TECHNICAL', NOW(), NOW()),
  ('Specialized Knowledge', 'TECHNICAL', NOW(), NOW()),
  ('Statistics', 'TECHNICAL', NOW(), NOW()),
  ('Taxes', 'TECHNICAL', NOW(), NOW()),
  -- Non-technical Learning Activities
  ('Behavioral Ethics', 'NON_TECHNICAL', NOW(), NOW()),
  ('Business Management & Organization', 'NON_TECHNICAL', NOW(), NOW()),
  ('Communications and Marketing', 'NON_TECHNICAL', NOW(), NOW()),
  ('Computer Software & Applications', 'NON_TECHNICAL', NOW(), NOW()),
  ('Personal Development', 'NON_TECHNICAL', NOW(), NOW()),
  ('Personnel/Human Resources', 'NON_TECHNICAL', NOW(), NOW()),
  ('Production', 'NON_TECHNICAL', NOW(), NOW());
