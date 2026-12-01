using TMS.Business.Entities;

namespace TMS.Business.Interfaces.Repositories;

public interface ITravelActivityRepository
{
    Task<List<TravelActivity>> GetTravelActivitiesForRequestAsync(
        int travelRequestId);

    Task<TravelActivity?> GetTravelActivityByIdAsync(
        int activityId,
        int employeeId);

    Task<TravelActivity?> GetTravelActivityForUpdateAsync(
        int activityId,
        int employeeId);

    Task<TravelActivity> CreateTravelActivityAsync(
        TravelActivity activity);

    Task SaveTravelActivityChangesAsync();

    Task DeleteTravelActivityAsync(TravelActivity activity);
}