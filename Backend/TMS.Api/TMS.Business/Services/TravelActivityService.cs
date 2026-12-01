using TMS.Business.Entities;
using TMS.Business.Enums;
using TMS.Business.Interfaces.Repositories;
using TMS.Business.Interfaces.Services;
using TMS.Business.Models.TravelActivities;

namespace TMS.Business.Services;

public class TravelActivityService : ITravelActivityService
{
    private readonly ITravelActivityRepository _travelActivityRepository;
    private readonly ITravelRequestRepository _travelRequestRepository;

    public TravelActivityService(
        ITravelActivityRepository travelActivityRepository,
        ITravelRequestRepository travelRequestRepository)
    {
        _travelActivityRepository = travelActivityRepository;
        _travelRequestRepository = travelRequestRepository;
    }

    public async Task<List<TravelActivity>> GetTravelActivitiesForRequestAsync(
        int travelRequestId,
        int employeeId)
    {
        var travelRequest = await _travelRequestRepository
            .GetTravelRequestByIdAsync(travelRequestId, employeeId);

        if (travelRequest is null)
            return new List<TravelActivity>();

        return await _travelActivityRepository
            .GetTravelActivitiesForRequestAsync(travelRequestId);
    }

    public async Task<TravelActivity?> GetTravelActivityByIdAsync(
        int activityId,
        int employeeId)
    {
        return await _travelActivityRepository
            .GetTravelActivityByIdAsync(activityId, employeeId);
    }

    public async Task<TravelActivity> CreateTravelActivityAsync(
        int travelRequestId,
        CreateTravelActivityCommand command)
    {
        var travelRequest = await _travelRequestRepository
            .GetTravelRequestByIdAsync(travelRequestId, command.EmployeeId);

        if (travelRequest is null)
            throw new KeyNotFoundException("Travel request not found.");

        ValidateTravelRequestForActivity(travelRequest);
        ValidateActivity(command, travelRequest);

        var activity = new TravelActivity
        {
            TravelRequestId = travelRequestId,
            Title = command.Title.Trim(),
            Description = command.Description?.Trim(),
            Location = command.Location.Trim(),
            StartDateTime = command.StartDateTime,
            EndDateTime = command.EndDateTime,
            CreatedAtUtc = DateTime.UtcNow
        };

        return await _travelActivityRepository
            .CreateTravelActivityAsync(activity);
    }

    public async Task<TravelActivity?> UpdateTravelActivityAsync(
        int activityId,
        CreateTravelActivityCommand command)
    {
        var activity = await _travelActivityRepository
            .GetTravelActivityForUpdateAsync(activityId, command.EmployeeId);

        if (activity is null)
            return null;

        ValidateTravelRequestForActivity(activity.TravelRequest);
        ValidateActivity(command, activity.TravelRequest);

        activity.Title = command.Title.Trim();
        activity.Description = command.Description?.Trim();
        activity.Location = command.Location.Trim();
        activity.StartDateTime = command.StartDateTime;
        activity.EndDateTime = command.EndDateTime;

        await _travelActivityRepository.SaveTravelActivityChangesAsync();

        return activity;
    }

    public async Task<bool> DeleteTravelActivityAsync(
        int activityId,
        int employeeId)
    {
        var activity = await _travelActivityRepository
            .GetTravelActivityForUpdateAsync(activityId, employeeId);

        if (activity is null)
            return false;

        ValidateTravelRequestForActivity(activity.TravelRequest);

        await _travelActivityRepository
            .DeleteTravelActivityAsync(activity);

        return true;
    }

    // Validation methods

    private static void ValidateTravelRequestForActivity(
        TravelRequest travelRequest)
    {
        if (travelRequest.Status != TravelRequestStatus.Approved)
        {
            throw new InvalidOperationException(
                "Activities can only be managed for approved travel requests.");
        }

        var currentDate = DateOnly.FromDateTime(DateTime.UtcNow);

        if (currentDate > travelRequest.ReturnDate)
        {
            throw new InvalidOperationException(
                "Activities cannot be modified after the trip return date.");
        }
    }

    private static void ValidateActivity(
        CreateTravelActivityCommand command,
        TravelRequest travelRequest)
    {
        if (string.IsNullOrWhiteSpace(command.Title))
            throw new ArgumentException("Activity title is required.");

        if (command.Title.Trim().Length > 150)
            throw new ArgumentException("Activity title cannot exceed 150 characters.");

        if (command.Description?.Length > 500)
            throw new ArgumentException("Description cannot exceed 500 characters.");

        if (string.IsNullOrWhiteSpace(command.Location))
            throw new ArgumentException("Activity location is required.");

        if (command.Location.Trim().Length > 250)
            throw new ArgumentException("Location cannot exceed 250 characters.");

        if (command.StartDateTime >= command.EndDateTime)
            throw new ArgumentException(
                "Activity end time must be after its start time.");

        var activityStartDate = DateOnly.FromDateTime(command.StartDateTime);
        var activityEndDate = DateOnly.FromDateTime(command.EndDateTime);

        if (activityStartDate < travelRequest.DepartureDate ||
            activityEndDate > travelRequest.ReturnDate)
        {
            throw new ArgumentException(
                "Activity dates must fall within the travel request dates.");
        }
    }
}