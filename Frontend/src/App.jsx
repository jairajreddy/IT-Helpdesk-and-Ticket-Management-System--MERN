import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/public/Home';
import About from './pages/public/About';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import { Unauthorized, NotFound } from './pages/public/StatusPages';

import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import RaiseTicket from './pages/employee/RaiseTicket';
import MyTickets from './pages/employee/MyTickets';
import EmployeeTicketDetails from './pages/employee/TicketDetails';
import EmployeeProfile from './pages/employee/Profile';

import TechnicianDashboard from './pages/technician/TechnicianDashboard';
import AssignedTickets from './pages/technician/AssignedTickets';
import TechnicianTicketDetails from './pages/technician/TechnicianTicketDetails';
import ResolutionHistory from './pages/technician/ResolutionHistory';
import TechnicianProfile from './pages/technician/Profile';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageEmployees from './pages/admin/ManageEmployees';
import ManageTechnicians from './pages/admin/ManageTechnicians';
import ManageTickets from './pages/admin/ManageTickets';
import AdminTicketDetails from './pages/admin/AdminTicketDetails';
import Reports from './pages/admin/Reports';

import './styles/global.css';

const PublicLayout = ({ children }) => <><Navbar/><div className="public-page">{children}</div><Footer/></>;

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicLayout><Home/></PublicLayout>}/>
          <Route path="/about" element={<PublicLayout><About/></PublicLayout>}/>
          <Route path="/login" element={<PublicLayout><Login/></PublicLayout>}/>
          <Route path="/register" element={<PublicLayout><Register/></PublicLayout>}/>
          <Route path="/unauthorized" element={<PublicLayout><Unauthorized/></PublicLayout>}/>

          <Route path="/employee/dashboard" element={<ProtectedRoute roles={['EMPLOYEE']}><EmployeeDashboard/></ProtectedRoute>}/>
          <Route path="/employee/tickets/new" element={<ProtectedRoute roles={['EMPLOYEE']}><RaiseTicket/></ProtectedRoute>}/>
          <Route path="/employee/tickets" element={<ProtectedRoute roles={['EMPLOYEE']}><MyTickets/></ProtectedRoute>}/>
          <Route path="/employee/tickets/:id" element={<ProtectedRoute roles={['EMPLOYEE']}><EmployeeTicketDetails/></ProtectedRoute>}/>
          <Route path="/employee/profile" element={<ProtectedRoute roles={['EMPLOYEE']}><EmployeeProfile/></ProtectedRoute>}/>

          <Route path="/technician/dashboard" element={<ProtectedRoute roles={['TECHNICIAN']}><TechnicianDashboard/></ProtectedRoute>}/>
          <Route path="/technician/tickets" element={<ProtectedRoute roles={['TECHNICIAN']}><AssignedTickets/></ProtectedRoute>}/>
          <Route path="/technician/tickets/:id" element={<ProtectedRoute roles={['TECHNICIAN']}><TechnicianTicketDetails/></ProtectedRoute>}/>
          <Route path="/technician/resolutions" element={<ProtectedRoute roles={['TECHNICIAN']}><ResolutionHistory/></ProtectedRoute>}/>
          <Route path="/technician/profile" element={<ProtectedRoute roles={['TECHNICIAN']}><TechnicianProfile/></ProtectedRoute>}/>

          <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard/></ProtectedRoute>}/>
          <Route path="/admin/employees" element={<ProtectedRoute roles={['ADMIN']}><ManageEmployees/></ProtectedRoute>}/>
          <Route path="/admin/technicians" element={<ProtectedRoute roles={['ADMIN']}><ManageTechnicians/></ProtectedRoute>}/>
          <Route path="/admin/tickets" element={<ProtectedRoute roles={['ADMIN']}><ManageTickets/></ProtectedRoute>}/>
          <Route path="/admin/tickets/:id" element={<ProtectedRoute roles={['ADMIN']}><AdminTicketDetails/></ProtectedRoute>}/>
          <Route path="/admin/reports" element={<ProtectedRoute roles={['ADMIN']}><Reports/></ProtectedRoute>}/>

          <Route path="*" element={<PublicLayout><NotFound/></PublicLayout>}/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
