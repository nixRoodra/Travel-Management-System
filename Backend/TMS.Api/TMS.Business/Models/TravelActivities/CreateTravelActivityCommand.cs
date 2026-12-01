using System;
using System.Collections.Generic;
using System.Text;

namespace TMS.Business.Models.TravelActivities
{
    public class CreateTravelActivityCommand
    {
        public int EmployeeId { get; set; }

        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

        public string Location { get; set; } = string.Empty;

        public DateTime StartDateTime { get; set; }

        public DateTime EndDateTime { get; set; }
    }
}
