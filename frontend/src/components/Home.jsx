import React, { useEffect, useMemo, useState } from 'react';
import './Home.css';
import { apibaseurl, callApi, imgurl } from '../lib';
import ProgressBar from './ProgressBar';

const fallbackMenus = [
    { mid: 1, icon: "dashboard.png", menu: "Dashboard" },
    { mid: 2, icon: "mytask.png", menu: "My Task" },
    { mid: 3, icon: "taskmanager.png", menu: "Task Manager" },
    { mid: 4, icon: "usermanager.png", menu: "User Manager" },
    { mid: 5, icon: "myprofile.png", menu: "My Profile" },
    { mid: 6, icon: "report.png", menu: "Report" }
];

const Home = () => {
    const isElanAdmin = localStorage.getItem("username") === "elan77@gmail.com";
    const [fullname, setFullname] = useState("");
    const [isProgress, setIsProgress] = useState("");
    const [menuList, setMenuList] = useState([]);
    const [selectedMenu, setSelectedMenu] = useState("Dashboard");
    const [roleName, setRoleName] = useState("");
    const [menuName, setMenuName] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedMenuIds, setSelectedMenuIds] = useState([]);
    const [users, setUsers] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [newTask, setNewTask] = useState({ task: "", desc: "" });
    const [roles, setRoles] = useState([
        { role: 1, rolename: "User" },
        { role: 2, rolename: "Manager" },
        { role: 3, rolename: "Admin" }
    ]);
    const [allMenus, setAllMenus] = useState(fallbackMenus);

    const visibleMenus = useMemo(() => {
        const list = (menuList && menuList.length ? menuList : fallbackMenus);
        return list.filter((m) => m.menu !== "Roles");
    }, [menuList]);

    function loadUinfo(res){
        setIsProgress(false);
        if(res.code != 200)
            return;
        setFullname(res.fullname);
        setMenuList(res.menulist || []);
    }

    async function requestApi(path, options = {}){
        const res = await fetch(apibaseurl + path, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Token": localStorage.getItem("token") || "",
                ...(options.headers || {})
            }
        });

        if(!res.ok)
            throw new Error("Request failed");

        const data = await res.json();
        if(data.code && data.code !== 200)
            throw new Error(data.message || "Request failed");

        return data;
    }

    async function loadRoleManagerData(jwtToken){
        try{
            const headers = { "Token": jwtToken };
            const [rolesResponse, menusResponse] = await Promise.all([
                fetch(apibaseurl + "/authservice/roles", { headers }),
                fetch(apibaseurl + "/authservice/menus", { headers })
            ]);

            if(rolesResponse.ok){
                const data = await rolesResponse.json();
                setRoles(data.data || data.roles || data);
            }

            if(menusResponse.ok){
                const data = await menusResponse.json();
                const menus = data.data || data.menus || data;
                setAllMenus(menus && menus.length > 0 ? menus : fallbackMenus);
            }
        }catch{
            setAllMenus(fallbackMenus);
        }
    }

    async function loadUsers(){
        setIsProgress(true);
        try{
            const headers = { "Token": localStorage.getItem("token") || "" };
            const response = await fetch(apibaseurl + "/authservice/users", { headers });
            
            if(response.ok){
                const data = await response.json();
                const usersList = data.data || data.users || [];
                
                // Map role IDs to role names
                const usersWithRoles = usersList.map((user) => {
                    const roleObj = roles.find((r) => r.role === user.role);
                    return {
                        ...user,
                        rolename: roleObj ? roleObj.rolename : `Role ${user.role}`
                    };
                });
                
                setUsers(usersWithRoles);
            } else {
                // Fallback sample data if endpoint not available
                setUsers([
                    { id: 1, email: "user1@example.com", fullname: "John Doe", phone: "1234567890", role: 1, rolename: "User", status: 1 },
                    { id: 2, email: "user2@example.com", fullname: "Jane Smith", phone: "0987654321", role: 2, rolename: "Manager", status: 1 },
                    { id: 3, email: "user3@example.com", fullname: "Bob Johnson", phone: "5555555555", role: 1, rolename: "User", status: 1 }
                ]);
            }
        }catch(error){
            console.error("Error loading users:", error);
            // Fallback sample data
            setUsers([
                { id: 1, email: "user1@example.com", fullname: "John Doe", phone: "1234567890", role: 1, rolename: "User", status: 1 },
                { id: 2, email: "user2@example.com", fullname: "Jane Smith", phone: "0987654321", role: 2, rolename: "Manager", status: 1 },
                { id: 3, email: "user3@example.com", fullname: "Bob Johnson", phone: "5555555555", role: 1, rolename: "User", status: 1 }
            ]);
        }finally{
            setIsProgress(false);
        }
    }

    async function loadTasks(){
        setIsProgress(true);
        try{
            const headers = { "Token": localStorage.getItem("token") || "" };
            const response = await fetch(apibaseurl + "/taskservice/tasks", { headers });
            
            if(response.ok){
                const data = await response.json();
                setTasks(data.data || data.tasks || []);
            } else {
                setTasks([]);
            }
        }catch(error){
            console.error("Error loading tasks:", error);
            setTasks([]);
        }finally{
            setIsProgress(false);
        }
    }

    async function addNewTask(){
        if(!newTask.task.trim()){
            alert("Please enter a task name");
            return;
        }

        setIsProgress(true);
        try{
            const headers = { 
                "Token": localStorage.getItem("token") || "",
                "Content-Type": "application/json"
            };
            const response = await fetch(apibaseurl + "/taskservice/tasks", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    task: newTask.task,
                    desc: newTask.desc,
                    status: 1
                })
            });

            if(response.ok){
                alert("Task added successfully!");
                setNewTask({ task: "", desc: "" });
                await loadTasks();
            } else {
                alert("Failed to add task");
            }
        }catch(error){
            console.error("Error adding task:", error);
            alert("Error adding task: " + error.message);
        }finally{
            setIsProgress(false);
        }
    }

    async function deleteTask(taskId){
        if(window.confirm("Are you sure you want to delete this task?")){
            setIsProgress(true);
            try{
                const headers = { "Token": localStorage.getItem("token") || "" };
                const response = await fetch(apibaseurl + "/taskservice/tasks/" + taskId, {
                    method: "DELETE",
                    headers
                });

                if(response.ok){
                    alert("Task deleted successfully!");
                    await loadTasks();
                } else {
                    alert("Failed to delete task");
                }
            }catch(error){
                console.error("Error deleting task:", error);
                alert("Error deleting task: " + error.message);
            }finally{
                setIsProgress(false);
            }
        }
    }

    async function addRole(){
        const name = roleName.trim();
        if(!name)
            return;

        const nextRole = roles.length ? Math.max(...roles.map((r) => Number(r.role))) + 1 : 1;
        const roleData = { role: nextRole, rolename: name };
        setRoles((prev) => [...prev, roleData]);
        setRoleName("");

        try{
            await requestApi("/authservice/roles", {
                method: "POST",
                body: JSON.stringify(roleData)
            });
        }catch{
            // Keep the UI responsive even when the backend endpoint is not added yet.
        }
    }

    async function addMenu(){
        const name = menuName.trim();
        if(!name)
            return;

        const nextMenu = allMenus.length ? Math.max(...allMenus.map((m) => Number(m.mid) || 0)) + 1 : 1;
        const menuData = { mid: nextMenu, icon: "dashboard.png", menu: name };
        setAllMenus((prev) => [...prev, menuData]);
        setMenuName("");

        try{
            await requestApi("/authservice/menus", {
                method: "POST",
                body: JSON.stringify(menuData)
            });
        }catch{
            // Local preview fallback for projects that only seeded pgAdmin manually.
        }
    }

    async function saveRoleMapping(){
        if(!selectedRole || selectedMenuIds.length === 0){
            alert("Please select a role and at least one menu.");
            return;
        }

        setIsProgress(true);
        
        try{
            for(let mid of selectedMenuIds){
                const mappingData = {
                    mid: Number(mid),
                    role: Number(selectedRole)
                };

                await requestApi("/authservice/rolesmapping", {
                    method: "POST",
                    body: JSON.stringify(mappingData)
                });
            }
            
            alert("All menu mappings saved successfully!");
            setSelectedRole("");
            setSelectedMenuIds([]);
        }catch(error){
            console.error("Error saving mapping:", error);
            alert("Failed to save role mapping: " + error.message);
        }finally{
            setIsProgress(false);
        }
    }

    function toggleMenu(mid){
        setSelectedMenuIds((prev) => (
            prev.includes(mid) ? prev.filter((id) => id !== mid) : [...prev, mid]
        ));
    }

    function logout(){
        localStorage.clear();
        window.location.replace("/");
    }

    useEffect(()=>{
        const token = localStorage.getItem("token");
        if(!token)
            logout();
        else{
            callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, token);
            setTimeout(() => loadRoleManagerData(token), 0);
        }
    }, []);

    useEffect(() => {
        if(selectedMenu === "User Manager"){
            loadUsers();
        }
    }, [selectedMenu]);

    useEffect(() => {
        if(selectedMenu === "Users"){
            loadUsers();
        }
    }, [selectedMenu]);

    useEffect(() => {
        if(selectedMenu === "Task Manager"){
            loadTasks();
        }
    }, [selectedMenu]);

    function renderContent(){
        if(selectedMenu === "Dashboard" || selectedMenu === "Roles")
            return (
                <div className='admin-dashboard'>
                    <div className='stats-section'>
                        <div className='stat-card'>
                            <div className='stat-number'>{roles.length}</div>
                            <div className='stat-label'>Roles</div>
                        </div>
                        <div className='stat-card'>
                            <div className='stat-number'>{allMenus.length}</div>
                            <div className='stat-label'>Menus</div>
                        </div>
                    </div>

                    <div className='section-label'>ACCESS CONTROL</div>

                    <div className='role-panel'>
                        <h3>Create Role</h3>
                        <div className='role-form'>
                            <input placeholder='Role name' value={roleName} onChange={(e) => setRoleName(e.target.value)} />
                            <button onClick={() => addRole()}>Add Role</button>
                        </div>
                    </div>

                    <div className='role-panel'>
                        <h3>Create Menu</h3>
                        <div className='role-form'>
                            <input placeholder='Menu name' value={menuName} onChange={(e) => setMenuName(e.target.value)} />
                            <button onClick={() => addMenu()}>Add Menu</button>
                        </div>
                    </div>

                    <div className='section-label'>PERMISSIONS</div>

                    <div className='role-panel'>
                        <h3>Map Menus With Roles</h3>
                        <div className='mapping-control'>
                            <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
                                <option value="">Select Role</option>
                                {roles.map((role) => (
                                    <option key={role.role} value={role.role}>{role.rolename}</option>
                                ))}
                            </select>
                        </div>

                        <div className='mapping-list'>
                            {allMenus.map((menu) => (
                                <label className='mapping-item' key={menu.mid}>
                                    <input
                                        type='checkbox'
                                        checked={selectedMenuIds.includes(menu.mid)}
                                        onChange={() => toggleMenu(menu.mid)}
                                    />
                                    <span>{menu.menu}</span>
                                </label>
                            ))}
                        </div>

                        <button className='mapping-add' onClick={() => saveRoleMapping()}>Add</button>
                    </div>

                    <div className='section-label'>ADMIN</div>

                    <div className='role-panel'>
                        <div className='users-header'>
                            <h3>Users</h3>
                            <button className='refresh-btn-small' onClick={() => loadUsers()}>Refresh</button>
                        </div>
                        
                        <div className='users-table-container'>
                            {users.length > 0 ? (
                                <table className='users-table'>
                                    <thead>
                                        <tr>
                                            <th>NAME</th>
                                            <th>EMAIL</th>
                                            <th>PHONE</th>
                                            <th>ROLE</th>
                                            <th>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((user) => (
                                            <tr key={user.id || user.userid}>
                                                <td>{user.fullname || user.name}</td>
                                                <td>{user.email}</td>
                                                <td>{user.phone}</td>
                                                <td><span className='role-badge'>{user.rolename || user.role}</span></td>
                                                <td><span className='status-badge active'>{user.status === 1 ? 'Active' : 'Inactive'}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className='no-users'>
                                    <p>No users found. Click "Refresh" to load the list.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );

        if(selectedMenu === "User Manager"){
            return (
                <div className='admin-dashboard'>
                    <div className='section-label'>ADMIN</div>
                    <div className='role-panel'>
                        <div className='users-header'>
                            <h3>Users</h3>
                            <button className='refresh-btn-small' onClick={() => loadUsers()}>Refresh</button>
                        </div>
                        
                        <div className='users-table-container'>
                            {users.length > 0 ? (
                                <table className='users-table'>
                                    <thead>
                                        <tr>
                                            <th>NAME</th>
                                            <th>EMAIL</th>
                                            <th>PHONE</th>
                                            <th>ROLE</th>
                                            <th>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((user) => (
                                            <tr key={user.id || user.userid}>
                                                <td>{user.fullname || user.name}</td>
                                                <td>{user.email}</td>
                                                <td>{user.phone}</td>
                                                <td><span className='role-badge'>{user.rolename || user.role}</span></td>
                                                <td><span className='status-badge active'>{user.status === 1 ? 'Active' : 'Inactive'}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className='no-users'>
                                    <p>No users found. Click "Refresh" to load the list.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        if(selectedMenu === "Users"){
            return (
                <div className='admin-dashboard'>
                    <div className='section-label'>USERS</div>
                    <div className='role-panel'>
                        <div className='users-header'>
                            <h3>All Users</h3>
                            <button className='refresh-btn-small' onClick={() => loadUsers()}>Refresh</button>
                        </div>
                        
                        <div className='users-table-container'>
                            {users.length > 0 ? (
                                <table className='users-table'>
                                    <thead>
                                        <tr>
                                            <th>NAME</th>
                                            <th>EMAIL</th>
                                            <th>PHONE</th>
                                            <th>ROLE</th>
                                            <th>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((user) => (
                                            <tr key={user.id || user.userid}>
                                                <td>{user.fullname || user.name}</td>
                                                <td>{user.email}</td>
                                                <td>{user.phone}</td>
                                                <td><span className='role-badge'>{user.rolename || user.role}</span></td>
                                                <td><span className='status-badge active'>{user.status === 1 ? 'Active' : 'Inactive'}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className='no-users'>
                                    <p>No users found. Click "Refresh" to load the list.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        if(selectedMenu === "Task Manager"){
            return (
                <div className='tasks-workspace'>
                    <div className='tasks-header'>
                        <div className='task-input-group'>
                            <input 
                                type='text' 
                                placeholder='Enter task name' 
                                value={newTask.task}
                                onChange={(e) => setNewTask({...newTask, task: e.target.value})}
                            />
                            <textarea 
                                placeholder='Enter task description' 
                                rows='3'
                                value={newTask.desc}
                                onChange={(e) => setNewTask({...newTask, desc: e.target.value})}
                            ></textarea>
                            <button className='refresh-btn' onClick={() => addNewTask()}>
                                Add Task
                            </button>
                        </div>
                        <button className='refresh-btn' onClick={() => loadTasks()}>
                            <img src="/refresh.png" alt="Refresh" /> Refresh Tasks
                        </button>
                    </div>
                    
                    <div className='tasks-container'>
                        {tasks.length > 0 ? (
                            <div className='tasks-grid'>
                                {tasks.map((task) => (
                                    <div className='task-card' key={task.id}>
                                        <h3>{task.task}</h3>
                                        <p>{task.desc}</p>
                                        <div className='task-actions'>
                                            <button className='delete-btn' onClick={() => deleteTask(task.id)}>Delete</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className='no-tasks'>
                                <p>No tasks found. Create one above to get started!</p>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return <div className='content-placeholder'>{selectedMenu}</div>;
    }

    return (
        <div className='home'>
            <div className='home-header'>
                <img src="/logo.png" alt='' />
                <div className='info'>
                    {fullname}
                    <img src="/shutdown.png" alt='' onClick={()=>logout()} />
                </div>
            </div>
            <div className='home-workspace'>
                <div className='home-menus'>
                    <ul>
                        {visibleMenus.map((m)=>(
                            <li className={selectedMenu === m.menu ? "active" : ""} key={m.mid} onClick={() => setSelectedMenu(m.menu)}>
                                <img src={imgurl + m.icon} alt='' />{m.menu}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className='home-content'>
                    {renderContent()}
                </div>
            </div>
            <div className='home-footer'>2500030884 - Copyright @ 2026. All rights reserved.</div>

            <ProgressBar isProgress={isProgress}/>
        </div>
    );
}

export default Home;