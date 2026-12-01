using TMS.Business.Entities;
using TMS.Business.Models.TravelActivities;

namespace TMS.Business.Interfaces.Services;

public interface ITravelActivityService
{
    Task<List<TravelActivity>> GetTravelActivitiesForRequestAsync(
        int travelRequestId,
        int employeeId);

    Task<TravelActivity?> GetTravelActivityByIdAsync(
        int activityId,
        int employeeId);

    Task<TravelActivity> CreateTravelActivityAsync(
        int travelRequestId,
        CreateTravelActivityCommand command);

    Task<TravelActivity?> UpdateTravelActivityAsync(
        int activityId,
        CreateTravelActivityCommand command);

    Task<bool> DeleteTravelActivityAsync(
        int activityId,
        int employeeId);
}