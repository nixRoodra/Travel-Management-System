namespace TMS.Api.DTOs.Employees
{
    public class UpdateEmployeeRequestDto
    {
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;

        public string EmployeeCode { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string Designation { get; set; } = string.Empty;

        public int GradeId { get; set; }
        public int? ManagerId { get; set; }
    }
}