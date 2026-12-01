using TMS.Business.Enums;

namespace TMS.Business.Models.TravelPolicies
{
    public class CreateTravelPolicyCommand
    {
        public string Name { get; set; } = string.Empty;

        public TravelPolicyType PolicyType { get; set; }

        public decimal? NumericValue { get; set; }

        public FlightClass? FlightClass { get; set; }

        public TrainClass? TrainClass { get; set; }

        public string Description { get; set; } = string.Empty;

        public int? GradeId { get; set; }

        public DateTime EffectiveFromUtc { get; set; }

        public DateTime? EffectiveToUtc { get; set; }
    }
}