-- =====================================================
-- DATABASE SETUP SCRIPT FOR TASKS AND PERMISSIONS
-- =====================================================

-- 1. ADD TASKS TABLE (if it doesn't exist)
CREATE TABLE IF NOT EXISTS tasks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task VARCHAR(255) NOT NULL,
    `desc` TEXT,
    status INT DEFAULT 1,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. UPDATE ROLE MAPPINGS TO GIVE ADMIN ACCESS TO USER MANAGER
-- Map User Manager (mid=4) to Admin (role=1)
INSERT INTO rolesmapping (mid, role) 
SELECT 4, 1 
WHERE NOT EXISTS (
    SELECT 1 FROM rolesmapping WHERE mid=4 AND role=1
);

-- 3. ADD TASK MANAGER MENU IF NOT EXISTS (for role 3 - Manager/Admin)
INSERT INTO menus (mid, icon, menu) 
SELECT 7, 'mytask.png', 'Task Manager'
WHERE NOT EXISTS (
    SELECT 1 FROM menus WHERE mid=7
);

-- 4. MAP TASK MANAGER MENU TO ADMIN/MANAGER ROLES
-- Map Task Manager (mid=7) to Admin (role=1)
INSERT INTO rolesmapping (mid, role) 
SELECT 7, 1 
WHERE NOT EXISTS (
    SELECT 1 FROM rolesmapping WHERE mid=7 AND role=1
);

-- Map Task Manager (mid=7) to Manager (role=3)
INSERT INTO rolesmapping (mid, role) 
SELECT 7, 3 
WHERE NOT EXISTS (
    SELECT 1 FROM rolesmapping WHERE mid=7 AND role=3
);

-- 5. VERIFY YOUR SETUP
-- Run these queries to verify:
SELECT 'Users' as category, COUNT(*) as count FROM users
UNION ALL
SELECT 'Menus', COUNT(*) FROM menus
UNION ALL
SELECT 'Roles', COUNT(*) FROM roles
UNION ALL
SELECT 'RoleMapping', COUNT(*) FROM rolesmapping;

-- View all users
SELECT * FROM users;

-- View all menus
SELECT * FROM menus;

-- View all roles
SELECT * FROM roles;

-- View role-menu mapping for Admin (role 1)
SELECT m.menu, r.rolename 
FROM rolesmapping rm
JOIN menus m ON rm.mid = m.mid
JOIN roles r ON rm.role = r.role
WHERE rm.role = 1
ORDER BY m.menu;
