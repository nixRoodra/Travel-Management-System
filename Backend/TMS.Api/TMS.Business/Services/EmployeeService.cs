using TMS.Business.Entities;
using TMS.Business.Interfaces.Repositories;
using TMS.Business.Interfaces.Services;
using TMS.Business.Models.Employees;

namespace TMS.Business.Services
{
    public class EmployeeService:IEmployeeService
    {
        private readonly IEmployeeRepository _employeeRepository;

        private readonly IPasswordHashService _passwordHashService;

        public EmployeeService(IEmployeeRepository employeeRepository,IPasswordHashService passwordHashService)
        {
            _employeeRepository = employeeRepository;

            _passwordHashService = passwordHashService;
            
        }

        public async Task<Employee> CreateEmployeeAsync(CreateEmployeeCommand command)
        {
            // Normalize input
            NormalizeCommand(command);

            // Validate uniqueness
            await ValidateUniquenessAsync(command);

            // Validate relationships
            await ValidateRelationshipsAsync(command);

            // Construct User
            var user = CreateUser(command);

            // Hash password
            user.PasswordHash = _passwordHashService.HashPassword(user,command.Password);

            // Construct Employee
            var employee = CreateEmployee(command, user);

            // Persist both entities
            return await _employeeRepository.CreateAsync(user, employee);
        }

        public async Task<Employee?> GetEmployeeByIdAsync(int employeeId) 
        {
            return await _employeeRepository.GetEmployeeByIdAsync(employeeId);
        }

        public async Task<List<Employee>> GetAllEmployeeAsync()
        {
            return await _employeeRepository.GetAllEmployeeAsync();
        }


        //helper methods
        private static void NormalizeCommand(CreateEmployeeCommand command)
        {
            command.FullName = command.FullName.Trim();
            command.Email = command.Email.Trim().ToUpperInvariant();
            command.EmployeeCode = command.EmployeeCode.Trim();
            command.Designation = command.Designation.Trim();
        }

        private async Task ValidateUniquenessAsync(CreateEmployeeCommand command)
        {
            if (await _employeeRepository.EmailExistsAsync(command.Email))
            {
                throw new InvalidOperationException(
                    "Email is already registered.");
            }

            if (await _employeeRepository.EmployeeCodeExistsAsync(command.EmployeeCode))
            {
                throw new InvalidOperationException(
                    "Employee code already exists.");
            }
        }

        private async Task ValidateRelationshipsAsync(CreateEmployeeCommand command)
        {
            if (!await _employeeRepository.RoleExistsAsync(command.RoleId))
            {
                throw new ArgumentException(
                    "Selected role does not exist.");
            }

            if (!await _employeeRepository.DepartmentExistsAsync(command.DepartmentId))
            {
                throw new ArgumentException(
                    "Selected department does not exist.");
            }

            if (command.ManagerId.HasValue && !await _employeeRepository.IsManagerAsync(command.ManagerId.Value))
            {
                throw new ArgumentException(
                    "Selected manager does not exist.");
            }

            if (!await _employeeRepository.GradeExistsAsync(command.GradeId))
            {
                throw new ArgumentException("Invalid grade selected.");
            }
        }

        private User CreateUser(CreateEmployeeCommand command)
        {
            return new User
            {
                FullName = command.FullName,
                Email = command.Email,
                RoleId = command.RoleId
            };
        }

        private Employee CreateEmployee(CreateEmployeeCommand command,User user)
        {
            return new Employee
            {
                EmployeeCode = command.EmployeeCode,
                DepartmentId = command.DepartmentId,
                Designation = command.Designation,
                ManagerId = command.ManagerId,
                GradeId = command.GradeId,
                User = user

            };
        }

        public async Task<Employee?> UpdateEmployeeAsync(
    int employeeId,
    UpdateEmployeeCommand command)
        {
            // Retrieve tracked employee
            var employee = await _employeeRepository
                .GetEmployeeForUpdateAsync(employeeId);

            if (employee == null)
                return null;

            // Normalize input
            NormalizeUpdateCommand(command);

            // Validate uniqueness
            await ValidateUpdateUniquenessAsync(employee, command);

            // Validate relationships
            await ValidateUpdateRelationshipsAsync(employeeId, command);

            // Update User properties
            employee.User.FullName = command.FullName;
            employee.User.Email = command.Email;

            // Update Employee properties
            employee.EmployeeCode = command.EmployeeCode;
            employee.DepartmentId = command.DepartmentId;
            employee.Designation = command.Designation;
            employee.GradeId = command.GradeId;
            employee.ManagerId = command.ManagerId;

            return await _employeeRepository.UpdateEmployeeAsync(employee);
        }


        private static void NormalizeUpdateCommand(UpdateEmployeeCommand command)
        {
            command.FullName = command.FullName.Trim();
            command.Email = command.Email.Trim().ToUpperInvariant();
            command.EmployeeCode = command.EmployeeCode.Trim();
            command.Designation = command.Designation.Trim();
        }

        private async Task ValidateUpdateUniquenessAsync(
    Employee employee,
    UpdateEmployeeCommand command)
        {
            if (await _employeeRepository.EmailExistsForAnotherUserAsync(
                command.Email, employee.UserId))
            {
                throw new InvalidOperationException(
                    "Email is already registered.");
            }

            if (await _employeeRepository.EmployeeCodeExistsForAnotherEmployeeAsync(
                command.EmployeeCode, employee.Id))
            {
                throw new InvalidOperationException(
                    "Employee code already exists.");
            }
        }


        private async Task ValidateUpdateRelationshipsAsync(
    int employeeId,
    UpdateEmployeeCommand command)
        {
            if (!await _employeeRepository.DepartmentExistsAsync(command.DepartmentId))
            {
                throw new ArgumentException("Selected department does not exist.");
            }

            if (!await _employeeRepository.GradeExistsAsync(command.GradeId))
            {
                throw new ArgumentException("Invalid grade selected.");
            }

            if (command.ManagerId.HasValue)
            {
                //if (command.ManagerId.Value == employeeId)
                //{
                //    throw new ArgumentException(
                //        "An employee cannot be their own manager.");
                //}

                if (!await _employeeRepository.IsManagerAsync(command.ManagerId.Value))
                {
                    throw new ArgumentException(
                        "Selected manager does not exist or is not a manager.");
                }
                await ValidateManagerHierarchyAsync(
                        employeeId,
                        command.ManagerId.Value);
            }
        }


        private async Task ValidateManagerHierarchyAsync(
    int employeeId,
    int managerId)
        {
            var visitedEmployees = new HashSet<int>();

            int? currentManagerId = managerId;

            while (currentManagerId.HasValue)
            {
                if (currentManagerId.Value == employeeId)
                {
                    throw new ArgumentException(
                        "This manager assignment would create a circular reporting hierarchy.");
                }

                if (!visitedEmployees.Add(currentManagerId.Value))
                {
                    throw new InvalidOperationException(
                        "The existing reporting hierarchy contains a cycle.");
                }

                currentManagerId = await _employeeRepository
                    .GetManagerIdAsync(currentManagerId.Value);
            }
        }
    }
}
